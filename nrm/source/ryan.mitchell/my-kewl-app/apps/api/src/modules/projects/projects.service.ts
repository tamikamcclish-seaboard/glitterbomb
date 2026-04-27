/**
 * @module projects/service
 * @description Business logic layer for the Projects domain.
 * Handles project listing, CRUD operations, and task-count formatting.
 * Delegates data access to {@link ProjectRepository}.
 */
import type { CreateProjectInput, UpdateProjectInput } from '@my-kewl-app/shared';
import { ProjectRepository } from './projects.repository.js';
import { AppError } from '../../utils/errors.js';
import logger from '../../utils/logger.js';

/**
 * Transforms a raw Prisma project record into an API-friendly shape by
 * flattening `_count.tasks` into a top-level `taskCount` field.
 *
 * @param project - Raw project record from the repository
 * @returns Formatted project with `taskCount` instead of `_count`
 */
function formatProject(project: Record<string, unknown>) {
  const raw = project as Record<string, unknown> & { _count?: { tasks: number } };
  const { _count, ...rest } = raw;
  return {
    ...rest,
    taskCount: _count?.tasks ?? 0,
  };
}

/**
 * Service class encapsulating all project-related business logic.
 * Injected with a {@link ProjectRepository} for data access.
 */
export class ProjectService {
  constructor(private repository: ProjectRepository) {}

  async list() {
    const projects = await this.repository.findMany();
    return projects.map(formatProject);
  }

  async getById(id: string) {
    const project = await this.repository.findById(id);
    if (!project) throw AppError.notFound('Project not found');
    return formatProject(project);
  }

  async create(input: CreateProjectInput) {
    const project = await this.repository.create(input.name);
    logger.info({ projectId: project.id }, 'Project created');
    return formatProject(project);
  }

  async update(id: string, input: UpdateProjectInput) {
    try {
      const project = await this.repository.update(id, input.name);
      logger.info({ projectId: id }, 'Project updated');
      return formatProject(project);
    } catch {
      throw AppError.notFound('Project not found');
    }
  }

  async delete(id: string) {
    try {
      await this.repository.delete(id);
      logger.info({ projectId: id }, 'Project deleted');
    } catch {
      throw AppError.notFound('Project not found');
    }
  }
}
