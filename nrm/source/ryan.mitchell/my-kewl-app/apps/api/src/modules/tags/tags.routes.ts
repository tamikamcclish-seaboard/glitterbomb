/**
 * @module tags/routes
 * @description Express route definitions for the Tags resource and Task-Tag assignments.
 * Tag management routes are mounted at `/api/v1/tags`.
 * Task-tag assignment routes are mounted at `/api/v1/tasks/:id/tags`.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { createTagSchema } from '@my-kewl-app/shared';
import { TagService } from './tags.service.js';
import { validate } from '../../middleware/validation.middleware.js';

/**
 * Creates and returns an Express router with Tag CRUD endpoints.
 *
 * @param tagService - Injected tag service for business logic
 * @returns Configured Express router
 */
export function createTagRoutes(tagService: TagService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/tags:
   *   get:
   *     summary: List all tags
   *     description: Returns all tags sorted alphabetically by name.
   *     tags: [Tags]
   *     responses:
   *       200:
   *         description: Array of tags
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Tag'
   */
  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const tags = await tagService.list();
      res.json(tags);
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/tags:
   *   post:
   *     summary: Create a tag
   *     description: Creates a new tag. Tag names must be unique.
   *     tags: [Tags]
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
   *                 maxLength: 100
   *     responses:
   *       201:
   *         description: Tag created
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Tag'
   *       400:
   *         description: Validation error or duplicate tag name
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.post(
    '/',
    validate(createTagSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const tag = await tagService.create(req.body);
        res.status(201).json(tag);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * @openapi
   * /api/v1/tags/{id}:
   *   delete:
   *     summary: Delete a tag
   *     description: Permanently deletes a tag and removes it from all tasks.
   *     tags: [Tags]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       204:
   *         description: Tag deleted
   *       404:
   *         description: Tag not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await tagService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}

/**
 * Creates and returns an Express router for assigning/removing tags on a task.
 * Uses `mergeParams: true` to access the parent `:id` param (task ID).
 *
 * @param tagService - Injected tag service for business logic
 * @returns Configured Express router
 */
export function createTaskTagRoutes(tagService: TagService): Router {
  const router = Router({ mergeParams: true });

  /**
   * @openapi
   * /api/v1/tasks/{id}/tags/{tagId}:
   *   post:
   *     summary: Assign a tag to a task
   *     description: Creates an association between a task and a tag.
   *     tags: [Task Tags]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         description: Task ID
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: path
   *         name: tagId
   *         required: true
   *         description: Tag ID
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       201:
   *         description: Tag assigned to task
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 message:
   *                   type: string
   *                   example: Tag assigned
   *       400:
   *         description: Tag already assigned or task/tag not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.post('/:tagId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await tagService.assignToTask(req.params.id, req.params.tagId);
      res.status(201).json({ message: 'Tag assigned' });
    } catch (error) {
      next(error);
    }
  });

  /**
   * @openapi
   * /api/v1/tasks/{id}/tags/{tagId}:
   *   delete:
   *     summary: Remove a tag from a task
   *     description: Removes the association between a task and a tag.
   *     tags: [Task Tags]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         description: Task ID
   *         schema:
   *           type: string
   *           format: uuid
   *       - in: path
   *         name: tagId
   *         required: true
   *         description: Tag ID
   *         schema:
   *           type: string
   *           format: uuid
   *     responses:
   *       204:
   *         description: Tag removed from task
   *       404:
   *         description: Tag assignment not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiError'
   */
  router.delete('/:tagId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await tagService.removeFromTask(req.params.id, req.params.tagId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
