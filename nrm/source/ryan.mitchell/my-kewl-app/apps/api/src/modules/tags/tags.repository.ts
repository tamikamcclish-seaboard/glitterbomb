/**
 * @module tags/repository
 * @description Data access layer for the Tags domain.
 * Encapsulates all Prisma queries for tags and task-tag join records.
 */
import { PrismaClient } from '@prisma/client';

/**
 * Repository class encapsulating all tag-related database operations.
 * Injected with a {@link PrismaClient} for data access.
 */
export class TagRepository {
  constructor(private prisma: PrismaClient) {}

  /** Returns all tags sorted alphabetically by name. */
  async findMany() {
    return this.prisma.tag.findMany({ orderBy: { name: 'asc' } });
  }

  /**
   * Creates a new tag.
   * @param name - Unique tag name
   */
  async create(name: string) {
    return this.prisma.tag.create({ data: { name } });
  }

  /**
   * Deletes a tag by ID. Cascading delete removes all task-tag assignments.
   * @param id - UUID of the tag
   */
  async delete(id: string) {
    return this.prisma.tag.delete({ where: { id } });
  }

  /**
   * Creates a task-tag association.
   * @param taskId - UUID of the task
   * @param tagId - UUID of the tag
   */
  async assignToTask(taskId: string, tagId: string) {
    return this.prisma.taskTag.create({
      data: { taskId, tagId },
    });
  }

  /**
   * Removes a task-tag association.
   * @param taskId - UUID of the task
   * @param tagId - UUID of the tag
   */
  async removeFromTask(taskId: string, tagId: string) {
    return this.prisma.taskTag.delete({
      where: { taskId_tagId: { taskId, tagId } },
    });
  }
}
