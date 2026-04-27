import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TagService } from './tags.service.js';
import { TagRepository } from './tags.repository.js';
import { AppError } from '../../utils/errors.js';

function createMockRepo() {
  return {
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    assignToTask: vi.fn(),
    removeFromTask: vi.fn(),
  } as unknown as TagRepository;
}

describe('TagService', () => {
  let service: TagService;
  let repo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    repo = createMockRepo();
    service = new TagService(repo as unknown as TagRepository);
  });

  describe('list', () => {
    it('returns all tags', async () => {
      const tags = [
        { id: '1', name: 'Urgent' },
        { id: '2', name: 'Bug' },
      ];
      (repo.findMany as ReturnType<typeof vi.fn>).mockResolvedValue(tags);

      const result = await service.list();
      expect(result).toEqual(tags);
    });
  });

  describe('create', () => {
    it('creates and returns a tag', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue({ id: 't1', name: 'Feature' });

      const result = await service.create({ name: 'Feature' });
      expect((result as Record<string, unknown>).name).toBe('Feature');
    });

    it('throws BadRequest for duplicate names', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Unique constraint'));

      await expect(service.create({ name: 'Dup' })).rejects.toThrow(AppError);
      await expect(service.create({ name: 'Dup' })).rejects.toThrow(
        'Tag with this name already exists',
      );
    });
  });

  describe('delete', () => {
    it('deletes a tag', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(service.delete('1')).resolves.toBeUndefined();
    });

    it('throws NotFound when tag does not exist', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Record not found'));

      await expect(service.delete('x')).rejects.toThrow('Tag not found');
    });
  });

  describe('assignToTask', () => {
    it('assigns tag to task', async () => {
      (repo.assignToTask as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(service.assignToTask('task-1', 'tag-1')).resolves.toBeUndefined();
      expect(repo.assignToTask).toHaveBeenCalledWith('task-1', 'tag-1');
    });

    it('throws BadRequest if already assigned', async () => {
      (repo.assignToTask as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Unique constraint'),
      );

      await expect(service.assignToTask('t', 'g')).rejects.toThrow(AppError);
    });
  });

  describe('removeFromTask', () => {
    it('removes tag from task', async () => {
      (repo.removeFromTask as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(service.removeFromTask('task-1', 'tag-1')).resolves.toBeUndefined();
    });

    it('throws NotFound when assignment does not exist', async () => {
      (repo.removeFromTask as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Record not found'),
      );

      await expect(service.removeFromTask('t', 'g')).rejects.toThrow('Tag assignment not found');
    });
  });
});
