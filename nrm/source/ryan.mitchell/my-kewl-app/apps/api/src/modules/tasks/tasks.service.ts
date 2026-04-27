/**
 * @module tasks/service
 * @description Business logic layer for the Tasks domain.
 * Handles task listing, CRUD operations, and status toggling.
 * Delegates data access to {@link TaskRepository}.
 */
import type { CreateTaskInput, UpdateTaskInput, ListTasksQuery } from '@my-kewl-app/shared';
import { TaskRepository } from './tasks.repository.js';
import { AppError } from '../../utils/errors.js';
import logger from '../../utils/logger.js';

/**
 * Transforms a raw Prisma task record into an API-friendly shape by
 * flattening the `taskTags` join-table into a `tags` array.
 *
 * @param task - Raw task record from the repository
 * @returns Formatted task with `tags` array instead of `taskTags`
 */
function formatTask(task: Record<string, unknown>) {
  const raw = task as Record<string, unknown> & {
    taskTags?: Array<{ tag: Record<string, unknown> }>;
  };
  const { taskTags, ...rest } = raw;
  return {
    ...rest,
    tags: taskTags?.map((tt) => tt.tag) ?? [],
  };
}

/**
 * Service class encapsulating all task-related business logic.
 * Injected with a {@link TaskRepository} for data access.
 */
export class TaskService {
  constructor(private repository: TaskRepository) {}

  /**
   * Lists tasks with filtering, sorting, and pagination.
   *
   * @param query - Query parameters (status, priority, search, sort, pagination)
   * @returns Paginated result with formatted tasks
   */
  async list(query: ListTasksQuery) {
    const result = await this.repository.findMany(query);
    return {
      ...result,
      data: result.data.map(formatTask),
    };
  }

  /**
   * Retrieves a single task by ID.
   *
   * @param id - UUID of the task
   * @returns Formatted task
   * @throws {AppError} 404 if the task does not exist
   */
  async getById(id: string) {
    const task = await this.repository.findById(id);
    if (!task) throw AppError.notFound('Task not found');
    return formatTask(task);
  }

  /**
   * Creates a new task.
   *
   * @param input - Validated task creation payload
   * @returns The newly created task
   */
  async create(input: CreateTaskInput) {
    const task = await this.repository.create(input);
    logger.info({ taskId: task.id }, 'Task created');
    return formatTask(task);
  }

  /**
   * Partially updates an existing task.
   *
   * @param id - UUID of the task to update
   * @param input - Validated partial update payload
   * @returns The updated task
   * @throws {AppError} 404 if the task does not exist
   */
  async update(id: string, input: UpdateTaskInput) {
    try {
      const task = await this.repository.update(id, input);
      logger.info({ taskId: id }, 'Task updated');
      return formatTask(task);
    } catch {
      throw AppError.notFound('Task not found');
    }
  }

  /**
   * Permanently deletes a task.
   *
   * @param id - UUID of the task to delete
   * @throws {AppError} 404 if the task does not exist
   */
  async delete(id: string) {
    try {
      await this.repository.delete(id);
      logger.info({ taskId: id }, 'Task deleted');
    } catch {
      throw AppError.notFound('Task not found');
    }
  }

  /**
   * Toggles a task's status between TODO and DONE.
   *
   * @param id - UUID of the task to toggle
   * @returns The task with its new status
   * @throws {AppError} 404 if the task does not exist
   */
  async toggleStatus(id: string) {
    const task = await this.repository.toggleStatus(id);
    if (!task) throw AppError.notFound('Task not found');
    logger.info({ taskId: id, newStatus: task.status }, 'Task status toggled');
    return formatTask(task);
  }
}
