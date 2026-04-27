/**
 * @module tasks/routes
 * @description Express route definitions for the Tasks resource.
 * All routes are mounted at `/api/v1/tasks` and require Entra ID authentication
 * (bypassed in development when `DEV_AUTH_BYPASS=true`).
 */
import { Router, Request, Response, NextFunction } from 'express';
import {
  createTaskSchema,
  updateTaskSchema,
  listTasksQuerySchema,
} from '@my-kewl-app/shared';
import { TaskService } from './tasks.service.js';
import { validate } from '../../middleware/validation.middleware.js';

/**
 * Creates and returns an Express router with all Task endpoints wired to the
 * provided {@link TaskService} instance.
 *
 * @param taskService - Injected task service for business logic
 * @returns Configured Express router
 */
export function createTaskRoutes(taskService: TaskService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/tasks:
   *   get:
   *     summary: List tasks
   *     description: Returns a paginated, filterable, sortable list of tasks with their tags and project.
   *     tags: [Tasks]
   *     parameters:
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [TODO, DONE]
   *       - in: query
   *         name: priority
   *         schema:
   *           type: string
   *           enum: [HIGH, MEDIUM, LOW]
   *       - in: query
   *         name: projectId
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: query
   *         name: tagId
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *           maxLength: 200
   *         description: Free-text search across title and notes
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *           enum: [dueDate, priority, createdAt, title]
   *           default: createdAt
   *       - in: query
   *         name: sortOrder
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *       - in: query
   *         name: offset
   *         schema:
   *           type: integer
   *           minimum: 0
   *           default: 0
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *     responses:
   *       200:
   *         description: Paginated list of tasks
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/PaginatedTasks'
   */
  router.get(
    '/',
    validate(listTasksQuerySchema, 'query'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await taskService.list(req.query as never);
        res.json(result);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/tasks:
   *   post:
   *     summary: Create a task
   *     description: Creates a new task. Only `title` is required.
   *     tags: [Tasks]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [title]
   *             properties:
   *               title:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 500
   *               notes:
   *                 type: string
   *                 nullable: true
   *                 maxLength: 5000
   *               dueDate:
   *                 type: string
   *                 format: date-time
   *                 nullable: true
   *               priority:
   *                 type: string
   *                 enum: [HIGH, MEDIUM, LOW]
   *                 nullable: true
   *               projectId:
   *                 type: string
   *                 format: uuid
   *                 nullable: true
   *     responses:
   *       201:
   *         description: Task created
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Task'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.post(
    '/',
    validate(createTaskSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const task = await taskService.create(req.body);
        res.status(201).json(task);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/tasks/{id}:
   *   get:
   *     summary: Get a task by ID
   *     description: Returns a single task with its tags and project.
   *     tags: [Tasks]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Task found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Task'
   *       404:
   *         description: Task not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await taskService.getById(req.params.id);
      res.json(task);
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/tasks/{id}:
   *   patch:
   *     summary: Update a task
   *     description: Partially updates a task. Only provided fields are changed.
   *     tags: [Tasks]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               title:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 500
   *               notes:
   *                 type: string
   *                 nullable: true
   *                 maxLength: 5000
   *               dueDate:
   *                 type: string
   *                 format: date-time
   *                 nullable: true
   *               priority:
   *                 type: string
   *                 enum: [HIGH, MEDIUM, LOW]
   *                 nullable: true
   *               status:
   *                 type: string
   *                 enum: [TODO, DONE]
   *               projectId:
   *                 type: string
   *                 format: uuid
   *                 nullable: true
   *     responses:
   *       200:
   *         description: Task updated
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Task'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   *       404:
   *         description: Task not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.patch(
    '/:id',
    validate(updateTaskSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const task = await taskService.update(req.params.id, req.body);
        res.json(task);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/tasks/{id}:
   *   delete:
   *     summary: Delete a task
   *     description: Permanently deletes a task and its tag assignments.
   *     tags: [Tasks]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       204:
   *         description: Task deleted
   *       404:
   *         description: Task not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await taskService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/tasks/{id}/toggle:
   *   patch:
   *     summary: Toggle task status
   *     description: Flips the task status between TODO and DONE.
   *     tags: [Tasks]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Task status toggled
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Task'
   *       404:
   *         description: Task not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.patch('/:id/toggle', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await taskService.toggleStatus(req.params.id);
      res.json(task);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
