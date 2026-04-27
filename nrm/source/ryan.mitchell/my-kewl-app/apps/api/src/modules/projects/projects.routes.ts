/**
 * @module projects/routes
 * @description Express route definitions for the Projects resource.
 * All routes are mounted at `/api/v1/projects` and require Entra ID authentication.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { createProjectSchema, updateProjectSchema } from '@my-kewl-app/shared';
import { ProjectService } from './projects.service.js';
import { validate } from '../../middleware/validation.middleware.js';

/**
 * Creates and returns an Express router with all Project endpoints wired to the
 * provided {@link ProjectService} instance.
 *
 * @param projectService - Injected project service for business logic
 * @returns Configured Express router
 */
export function createProjectRoutes(projectService: ProjectService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/projects:
   *   get:
   *     summary: List all projects
   *     description: Returns all projects sorted by name, each with a task count.
   *     tags: [Projects]
   *     responses:
   *       200:
   *         description: Array of projects
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Project'
   */
  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const projects = await projectService.list();
      res.json(projects);
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/projects:
   *   post:
   *     summary: Create a project
   *     description: Creates a new project with the given name.
   *     tags: [Projects]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [name]
   *             properties:
   *               name:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 200
   *     responses:
   *       201:
   *         description: Project created
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Project'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.post(
    '/',
    validate(createProjectSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const project = await projectService.create(req.body);
        res.status(201).json(project);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/projects/{id}:
   *   get:
   *     summary: Get a project by ID
   *     description: Returns a single project with its task count.
   *     tags: [Projects]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       200:
   *         description: Project found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Project'
   *       404:
   *         description: Project not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await projectService.getById(req.params.id);
      res.json(project);
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/projects/{id}:
   *   patch:
   *     summary: Update a project
   *     description: Renames the project.
   *     tags: [Projects]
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
   *             required: [name]
   *             properties:
   *               name:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 200
   *     responses:
   *       200:
   *         description: Project updated
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Project'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   *       404:
   *         description: Project not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.patch(
    '/:id',
    validate(updateProjectSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const project = await projectService.update(req.params.id, req.body);
        res.json(project);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/projects/{id}:
   *   delete:
   *     summary: Delete a project
   *     description: Deletes the project. Tasks assigned to it are orphaned (projectId set to null).
   *     tags: [Projects]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       204:
   *         description: Project deleted
   *       404:
   *         description: Project not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await projectService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
