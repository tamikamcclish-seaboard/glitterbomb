/**
 * @module tasks/repository
 * @description Data access layer for the Tasks domain.
 * Encapsulates all Prisma queries for tasks, including filtering,
 * sorting, pagination, and status toggling.
 */
import { PrismaClient, Prisma } from '@prisma/client';
import type { ListTasksQuery, CreateTaskInput, UpdateTaskInput } from '@my-kewl-app/shared';

/** Standard includes applied to all task queries to eager-load relations. */
const TASK_INCLUDES = {
  project: true,
  taskTags: { include: { tag: true } },
} as const;

/**
 * Repository class encapsulating all task-related database operations.
 * Injected with a {@link PrismaClient} for data access.
 */
export class TaskRepository {
  constructor(private prisma: PrismaClient) {}

  async findMany(query: ListTasksQuery) {
    const where: Prisma.TaskWhereInput = {};

    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.projectId) where.projectId = query.projectId;
    if (query.tagId) {
      where.taskTags = { some: { tagId: query.tagId } };
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { notes: { contains: query.search } },
      ];
    }

    const orderBy: Prisma.TaskOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.TaskOrderByWithRelationInput] =
        query.sortOrder || 'desc';
    }

    const [data, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: query.offset,
        take: query.limit,
        include: {
          project: true,
          taskTags: { include: { tag: true } },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return { data, total, offset: query.offset ?? 0, limit: query.limit ?? 20 };
  }

  async findById(id: string) {
    return this.prisma.task.findUnique({
      where: { id },
      include: {
        project: true,
        taskTags: { include: { tag: true } },
      },
    });
  }

  async create(input: CreateTaskInput) {
    return this.prisma.task.create({
      data: {
        title: input.title,
        notes: input.notes ?? null,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        priority: input.priority ?? null,
        projectId: input.projectId ?? null,
      },
      include: {
        project: true,
        taskTags: { include: { tag: true } },
      },
    });
  }

  async update(id: string, input: UpdateTaskInput) {
    return this.prisma.task.update({
      where: { id },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.dueDate !== undefined && {
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
        }),
        ...(input.priority !== undefined && { priority: input.priority }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.projectId !== undefined && { projectId: input.projectId }),
      },
      include: {
        project: true,
        taskTags: { include: { tag: true } },
      },
    });
  }

  async delete(id: string) {
    return this.prisma.task.delete({ where: { id } });
  }

  async toggleStatus(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) return null;

    return this.prisma.task.update({
      where: { id },
      data: { status: task.status === 'TODO' ? 'DONE' : 'TODO' },
      include: {
        project: true,
        taskTags: { include: { tag: true } },
      },
    });
  }
}
