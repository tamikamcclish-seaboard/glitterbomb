/**
 * @module tags/service
 * @description Business logic layer for the Tags domain.
 * Handles tag listing, CRUD operations, and task-tag assignment.
 * Delegates data access to {@link TagRepository}.
 */
import type { CreateTagInput } from '@my-kewl-app/shared';
import { TagRepository } from './tags.repository.js';
import { AppError } from '../../utils/errors.js';
import logger from '../../utils/logger.js';

/**
 * Service class encapsulating all tag-related business logic.
 * Injected with a {@link TagRepository} for data access.
 */
export class TagService {
  constructor(private repository: TagRepository) {}

  /** Lists all tags sorted alphabetically. */
  async list() {
    return this.repository.findMany();
  }

  /**
   * Creates a new tag.
   *
   * @param input - Validated tag creation payload
   * @returns The newly created tag
   * @throws {AppError} 400 if a tag with the same name already exists
   */
  async create(input: CreateTagInput) {
    try {
      const tag = await this.repository.create(input.name);
      logger.info({ tagId: tag.id }, 'Tag created');
      return tag;
    } catch {
      throw AppError.badRequest('Tag with this name already exists');
    }
  }

  /**
   * Permanently deletes a tag.
   *
   * @param id - UUID of the tag to delete
   * @throws {AppError} 404 if the tag does not exist
   */
  async delete(id: string) {
    try {
      await this.repository.delete(id);
      logger.info({ tagId: id }, 'Tag deleted');
    } catch {
      throw AppError.notFound('Tag not found');
    }
  }

  /**
   * Assigns a tag to a task.
   *
   * @param taskId - UUID of the task
   * @param tagId - UUID of the tag
   * @throws {AppError} 400 if already assigned or task/tag not found
   */
  async assignToTask(taskId: string, tagId: string) {
    try {
      await this.repository.assignToTask(taskId, tagId);
      logger.info({ taskId, tagId }, 'Tag assigned to task');
    } catch {
      throw AppError.badRequest('Tag is already assigned to this task or task/tag not found');
    }
  }

  /**
   * Removes a tag from a task.
   *
   * @param taskId - UUID of the task
   * @param tagId - UUID of the tag
   * @throws {AppError} 404 if the tag assignment does not exist
   */
  async removeFromTask(taskId: string, tagId: string) {
    try {
      await this.repository.removeFromTask(taskId, tagId);
      logger.info({ taskId, tagId }, 'Tag removed from task');
    } catch {
      throw AppError.notFound('Tag assignment not found');
    }
  }
}
