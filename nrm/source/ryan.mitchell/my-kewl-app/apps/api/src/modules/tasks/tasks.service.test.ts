import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TaskService } from './tasks.service.js';
import { TaskRepository } from './tasks.repository.js';
import { AppError } from '../../utils/errors.js';

// Create a mock repository
function createMockRepo() {
  return {
    findMany: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    toggleStatus: vi.fn(),
  } as unknown as TaskRepository;
}

describe('TaskService', () => {
  let service: TaskService;
  let repo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    repo = createMockRepo();
    service = new TaskService(repo as unknown as TaskRepository);
  });

  describe('list', () => {
    it('returns tasks with flattened tags', async () => {
      (repo.findMany as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: [
          {
            id: '1',
            title: 'Test task',
            status: 'TODO',
            taskTags: [{ tag: { id: 't1', name: 'urgent' } }],
          },
        ],
        total: 1,
        offset: 0,
        limit: 20,
      });

      const result = await service.list({ sortBy: 'createdAt', sortOrder: 'desc', offset: 0, limit: 20 });
      expect(result.total).toBe(1);
      expect((result.data[0] as Record<string, unknown>).tags).toEqual([
        { id: 't1', name: 'urgent' },
      ]);
      expect((result.data[0] as Record<string, unknown>)).not.toHaveProperty('taskTags');
    });

    it('passes query params to repository', async () => {
      (repo.findMany as ReturnType<typeof vi.fn>).mockResolvedValue({
        data: [],
        total: 0,
        offset: 0,
        limit: 20,
      });

      const query = { status: 'TODO' as const, priority: 'HIGH' as const, search: 'foo', sortBy: 'createdAt' as const, sortOrder: 'desc' as const, offset: 0, limit: 20 };
      await service.list(query);
      expect(repo.findMany).toHaveBeenCalledWith(query);
    });
  });

  describe('getById', () => {
    it('returns a task when found', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: '1',
        title: 'Found',
        taskTags: [],
      });

      const result = await service.getById('1');
      expect((result as Record<string, unknown>).id).toBe('1');
    });

    it('throws NotFound when task does not exist', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.getById('missing')).rejects.toThrow(AppError);
      await expect(service.getById('missing')).rejects.toThrow('Task not found');
    });
  });

  describe('create', () => {
    it('creates and returns a formatted task', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'new-1',
        title: 'New task',
        taskTags: [],
      });

      const result = await service.create({ title: 'New task' });
      expect((result as Record<string, unknown>).id).toBe('new-1');
      expect(repo.create).toHaveBeenCalledWith({ title: 'New task' });
    });
  });

  describe('update', () => {
    it('updates and returns a formatted task', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: '1',
        title: 'Updated',
        taskTags: [],
      });

      const result = await service.update('1', { title: 'Updated' });
      expect((result as Record<string, unknown>).title).toBe('Updated');
    });

    it('throws NotFound when update target does not exist', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Record not found'));

      await expect(service.update('missing', { title: 'x' })).rejects.toThrow('Task not found');
    });
  });

  describe('delete', () => {
    it('deletes a task', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(service.delete('1')).resolves.toBeUndefined();
      expect(repo.delete).toHaveBeenCalledWith('1');
    });

    it('throws NotFound when delete target does not exist', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Record not found'));

      await expect(service.delete('missing')).rejects.toThrow('Task not found');
    });
  });

  describe('toggleStatus', () => {
    it('toggles and returns formatted task', async () => {
      (repo.toggleStatus as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: '1',
        status: 'DONE',
        taskTags: [{ tag: { id: 't1', name: 'work' } }],
      });

      const result = await service.toggleStatus('1');
      expect((result as Record<string, unknown>).status).toBe('DONE');
      expect((result as Record<string, unknown>).tags).toEqual([{ id: 't1', name: 'work' }]);
    });

    it('throws NotFound when task to toggle does not exist', async () => {
      (repo.toggleStatus as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.toggleStatus('missing')).rejects.toThrow('Task not found');
    });
  });
});
