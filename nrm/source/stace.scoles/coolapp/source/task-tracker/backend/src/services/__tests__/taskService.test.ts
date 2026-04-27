import { describe, it, expect, vi, beforeEach } from 'vitest';

// vi.hoisted ensures mocks are available when vi.mock factory runs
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

import {
  validateCreateInput,
  validateUpdateInput,
  validateStatusTransition,
  ValidationError,
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  changeStatus,
  deleteTask,
  getTaskSummary,
} from '../taskService';
import { Task } from '../../types/task';

// Helper to build a mock Task object
function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Test task',
    description: null,
    priority: 'Medium',
    status: 'To Do',
    assignee: null,
    due_date: null,
    created_by: 'test-user',
    created_at: '2026-03-26T00:00:00Z',
    updated_at: '2026-03-26T00:00:00Z',
    ...overrides,
  };
}

describe('taskService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ────────────────────────────────────────────────────
  // Status Transitions (F5, F6)
  // ────────────────────────────────────────────────────
  describe('validateStatusTransition', () => {
    it('should allow To Do → In Progress', () => {
      expect(() => validateStatusTransition('To Do', 'In Progress')).not.toThrow();
    });

    it('should allow In Progress → Done', () => {
      expect(() => validateStatusTransition('In Progress', 'Done')).not.toThrow();
    });

    it('should allow In Progress → To Do (revert)', () => {
      expect(() => validateStatusTransition('In Progress', 'To Do')).not.toThrow();
    });

    it('should allow Done → In Progress (reopen)', () => {
      expect(() => validateStatusTransition('Done', 'In Progress')).not.toThrow();
    });

    it('should reject To Do → Done (no skipping)', () => {
      expect(() => validateStatusTransition('To Do', 'Done')).toThrow(ValidationError);
      expect(() => validateStatusTransition('To Do', 'Done')).toThrow(
        "Cannot transition from 'To Do' to 'Done'",
      );
    });

    it('should reject Done → To Do', () => {
      expect(() => validateStatusTransition('Done', 'To Do')).toThrow(ValidationError);
      expect(() => validateStatusTransition('Done', 'To Do')).toThrow(
        "Cannot transition from 'Done' to 'To Do'",
      );
    });

    it('should reject To Do → To Do (no-op)', () => {
      expect(() => validateStatusTransition('To Do', 'To Do')).toThrow(ValidationError);
    });

    it('should reject In Progress → In Progress (no-op)', () => {
      expect(() => validateStatusTransition('In Progress', 'In Progress')).toThrow(ValidationError);
    });

    it('should reject Done → Done (no-op)', () => {
      expect(() => validateStatusTransition('Done', 'Done')).toThrow(ValidationError);
    });
  });

  // ────────────────────────────────────────────────────
  // Input Validation — Create
  // ────────────────────────────────────────────────────
  describe('validateCreateInput', () => {
    it('should throw ValidationError when title is missing', () => {
      expect(() => validateCreateInput({ title: '' })).toThrow(ValidationError);
      expect(() => validateCreateInput({ title: '' })).toThrow('Title is required');
    });

    it('should throw ValidationError when title exceeds 200 characters', () => {
      const longTitle = 'A'.repeat(201);
      expect(() => validateCreateInput({ title: longTitle })).toThrow(ValidationError);
      expect(() => validateCreateInput({ title: longTitle })).toThrow('Title must be 200 characters or fewer');
    });

    it('should accept valid input without throwing', () => {
      expect(() =>
        validateCreateInput({ title: 'Valid task', priority: 'High' }),
      ).not.toThrow();
    });

    it('should throw ValidationError for invalid priority', () => {
      expect(() =>
        validateCreateInput({ title: 'Task', priority: 'Urgent' as any }),
      ).toThrow(ValidationError);
      expect(() =>
        validateCreateInput({ title: 'Task', priority: 'Urgent' as any }),
      ).toThrow('Priority must be one of: High, Medium, Low');
    });

    it('should throw ValidationError when description exceeds 2000 characters', () => {
      const longDesc = 'B'.repeat(2001);
      expect(() =>
        validateCreateInput({ title: 'Task', description: longDesc }),
      ).toThrow(ValidationError);
      expect(() =>
        validateCreateInput({ title: 'Task', description: longDesc }),
      ).toThrow('Description must be 2000 characters or fewer');
    });

    it('should throw ValidationError for invalid date format', () => {
      expect(() =>
        validateCreateInput({ title: 'Task', due_date: '03-26-2026' }),
      ).toThrow(ValidationError);
      expect(() =>
        validateCreateInput({ title: 'Task', due_date: '03-26-2026' }),
      ).toThrow('Due date must be a valid date in YYYY-MM-DD format');
    });

    it('should accept a valid YYYY-MM-DD date', () => {
      expect(() =>
        validateCreateInput({ title: 'Task', due_date: '2026-03-26' }),
      ).not.toThrow();
    });
  });

  // ────────────────────────────────────────────────────
  // Input Validation — Update
  // ────────────────────────────────────────────────────
  describe('validateUpdateInput', () => {
    it('should throw ValidationError when title exceeds 200 characters', () => {
      const longTitle = 'A'.repeat(201);
      expect(() => validateUpdateInput({ title: longTitle })).toThrow(ValidationError);
      expect(() => validateUpdateInput({ title: longTitle })).toThrow(
        'Title must be 200 characters or fewer',
      );
    });

    it('should throw ValidationError for invalid priority', () => {
      expect(() =>
        validateUpdateInput({ priority: 'Critical' as any }),
      ).toThrow(ValidationError);
      expect(() =>
        validateUpdateInput({ priority: 'Critical' as any }),
      ).toThrow('Priority must be one of: High, Medium, Low');
    });

    it('should accept valid partial updates without throwing', () => {
      expect(() => validateUpdateInput({ title: 'Updated title' })).not.toThrow();
      expect(() => validateUpdateInput({ priority: 'Low' })).not.toThrow();
      expect(() => validateUpdateInput({})).not.toThrow();
    });
  });

  // ────────────────────────────────────────────────────
  // Service methods (async, with mocked repository)
  // ────────────────────────────────────────────────────
  describe('getAllTasks', () => {
    it('should delegate to repository findAll with filters', async () => {
      // Arrange
      const tasks = [buildTask()];
      mockFindAll.mockResolvedValue(tasks);

      // Act
      const result = await getAllTasks({ status: ['To Do'] });

      // Assert
      expect(mockFindAll).toHaveBeenCalledWith({ status: ['To Do'] });
      expect(result).toEqual(tasks);
    });
  });

  describe('getTaskById', () => {
    it('should return a task when found', async () => {
      const task = buildTask();
      mockFindById.mockResolvedValue(task);

      const result = await getTaskById(1);

      expect(mockFindById).toHaveBeenCalledWith(1);
      expect(result).toEqual(task);
    });

    it('should return null when task not found', async () => {
      mockFindById.mockResolvedValue(null);

      const result = await getTaskById(999);

      expect(result).toBeNull();
    });
  });

  describe('createTask', () => {
    it('should validate and delegate to repository create', async () => {
      // Arrange
      const created = buildTask({ title: 'New task' });
      mockCreate.mockResolvedValue(created);

      // Act
      const result = await createTask({ title: 'New task' }, 'alice');

      // Assert
      expect(mockCreate).toHaveBeenCalledWith({ title: 'New task' }, 'alice');
      expect(result).toEqual(created);
    });

    it('should throw ValidationError on invalid input before calling repository', async () => {
      await expect(createTask({ title: '' }, 'alice')).rejects.toThrow(ValidationError);
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  describe('updateTask', () => {
    it('should validate, check existence, and delegate to repository update', async () => {
      // Arrange
      const existing = buildTask();
      const updated = buildTask({ title: 'Updated' });
      mockFindById.mockResolvedValue(existing);
      mockUpdate.mockResolvedValue(updated);

      // Act
      const result = await updateTask(1, { title: 'Updated' });

      // Assert
      expect(mockFindById).toHaveBeenCalledWith(1);
      expect(mockUpdate).toHaveBeenCalledWith(1, { title: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should return null when task does not exist', async () => {
      mockFindById.mockResolvedValue(null);

      const result = await updateTask(999, { title: 'Updated' });

      expect(result).toBeNull();
      expect(mockUpdate).not.toHaveBeenCalled();
    });
  });

  describe('changeStatus', () => {
    it('should validate transition and update status', async () => {
      // Arrange
      const existing = buildTask({ status: 'To Do' });
      const transitioned = buildTask({ status: 'In Progress' });
      mockFindById.mockResolvedValue(existing);
      mockUpdateStatus.mockResolvedValue(transitioned);

      // Act
      const result = await changeStatus(1, 'In Progress');

      // Assert
      expect(mockUpdateStatus).toHaveBeenCalledWith(1, 'In Progress');
      expect(result).toEqual(transitioned);
    });

    it('should return null when task does not exist', async () => {
      mockFindById.mockResolvedValue(null);

      const result = await changeStatus(999, 'In Progress');

      expect(result).toBeNull();
      expect(mockUpdateStatus).not.toHaveBeenCalled();
    });

    it('should throw ValidationError on invalid transition', async () => {
      const existing = buildTask({ status: 'To Do' });
      mockFindById.mockResolvedValue(existing);

      await expect(changeStatus(1, 'Done')).rejects.toThrow(ValidationError);
      expect(mockUpdateStatus).not.toHaveBeenCalled();
    });
  });

  describe('deleteTask', () => {
    it('should delegate to repository deleteById', async () => {
      mockDeleteById.mockResolvedValue(true);

      const result = await deleteTask(1);

      expect(mockDeleteById).toHaveBeenCalledWith(1);
      expect(result).toBe(true);
    });

    it('should return false when task does not exist', async () => {
      mockDeleteById.mockResolvedValue(false);

      const result = await deleteTask(999);

      expect(result).toBe(false);
    });
  });

  describe('getTaskSummary', () => {
    it('should delegate to repository getSummary', async () => {
      // Arrange
      const summary = { total: 5, todo: 2, inProgress: 1, done: 1, overdue: 1 };
      mockGetSummary.mockResolvedValue(summary);

      // Act
      const result = await getTaskSummary();

      // Assert
      expect(mockGetSummary).toHaveBeenCalled();
      expect(result).toEqual(summary);
    });
  });
});
