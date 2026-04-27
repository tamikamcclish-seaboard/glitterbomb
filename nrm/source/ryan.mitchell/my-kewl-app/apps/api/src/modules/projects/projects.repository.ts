/**
 * @module projects/repository
 * @description Data access layer for the Projects domain.
 * Encapsulates all Prisma queries for projects, including task-count aggregation.
 */
import { PrismaClient } from '@prisma/client';

/**
 * Repository class encapsulating all project-related database operations.
 * Injected with a {@link PrismaClient} for data access.
 */
export class ProjectRepository {
  constructor(private prisma: PrismaClient) {}

  async findMany() {
    return this.prisma.project.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { tasks: true } },
      },
    });
  }

  async findById(id: string) {
    return this.prisma.project.findUnique({
      where: { id },
      include: {
        _count: { select: { tasks: true } },
      },
    });
  }

  async create(name: string) {
    return this.prisma.project.create({
      data: { name },
      include: {
        _count: { select: { tasks: true } },
      },
    });
  }

  async update(id: string, name: string) {
    return this.prisma.project.update({
      where: { id },
      data: { name },
      include: {
        _count: { select: { tasks: true } },
      },
    });
  }

  async delete(id: string) {
    // Set tasks' projectId to null before deleting
    await this.prisma.task.updateMany({
      where: { projectId: id },
      data: { projectId: null },
    });
    return this.prisma.project.delete({ where: { id } });
  }
}
