import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProjectService } from './projects.service.js';
import { ProjectRepository } from './projects.repository.js';
import { AppError } from '../../utils/errors.js';

function createMockRepo() {
  return {
    findMany: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  } as unknown as ProjectRepository;
}

describe('ProjectService', () => {
  let service: ProjectService;
  let repo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    repo = createMockRepo();
    service = new ProjectService(repo as unknown as ProjectRepository);
  });

  describe('list', () => {
    it('returns projects with taskCount', async () => {
      (repo.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([
        { id: '1', name: 'Personal', _count: { tasks: 5 } },
        { id: '2', name: 'Work', _count: { tasks: 3 } },
      ]);

      const result = await service.list();
      expect(result).toHaveLength(2);
      expect((result[0] as Record<string, unknown>).taskCount).toBe(5);
      expect((result[0] as Record<string, unknown>)).not.toHaveProperty('_count');
    });
  });

  describe('getById', () => {
    it('returns project when found', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: '1',
        name: 'Personal',
        _count: { tasks: 2 },
      });

      const result = await service.getById('1');
      expect((result as Record<string, unknown>).name).toBe('Personal');
      expect((result as Record<string, unknown>).taskCount).toBe(2);
    });

    it('throws NotFound when project does not exist', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.getById('missing')).rejects.toThrow(AppError);
      await expect(service.getById('missing')).rejects.toThrow('Project not found');
    });
  });

  describe('create', () => {
    it('creates and returns a formatted project', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'p1',
        name: 'New Project',
        _count: { tasks: 0 },
      });

      const result = await service.create({ name: 'New Project' });
      expect((result as Record<string, unknown>).id).toBe('p1');
      expect((result as Record<string, unknown>).taskCount).toBe(0);
    });
  });

  describe('update', () => {
    it('updates and returns project', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: '1',
        name: 'Renamed',
        _count: { tasks: 1 },
      });

      const result = await service.update('1', { name: 'Renamed' });
      expect((result as Record<string, unknown>).name).toBe('Renamed');
    });

    it('throws NotFound when project does not exist', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Not found'));

      await expect(service.update('x', { name: 'x' })).rejects.toThrow('Project not found');
    });
  });

  describe('delete', () => {
    it('deletes project', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(service.delete('1')).resolves.toBeUndefined();
    });

    it('throws NotFound when project does not exist', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Not found'));

      await expect(service.delete('missing')).rejects.toThrow('Project not found');
    });
  });
});
