/**
 * @module locations-routes
 * Express routes for location management.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { LocationsService } from './locations.service.js';

export function createLocationsRouter(service: LocationsService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/locations:
   *   get:
   *     summary: List all locations
   *     tags: [Locations]
   *     responses:
   *       200:
   *         description: List of locations
   */
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const locations = await service.getAll();
      res.json(locations);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/locations:
   *   post:
   *     summary: Add a new location
   *     tags: [Locations]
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
   *     responses:
   *       201:
   *         description: Location created
   *       409:
   *         description: Duplicate location
   */
  router.post(
    '/',
    [
      body('name')
        .trim()
        .notEmpty()
        .withMessage('Location name is required')
        .isLength({ max: 200 })
        .withMessage('Location name must be 200 characters or less'),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: errors.array().map((e) => ({
            field: (e as any).path,
            message: e.msg,
          })),
        });
        return;
      }
      try {
        const location = await service.create(req.body.name.trim());
        res.status(201).json(location);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/locations/{id}:
   *   delete:
   *     summary: Delete a location
   *     tags: [Locations]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       204:
   *         description: Location deleted
   *       404:
   *         description: Not found
   */
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await service.delete(parseInt(req.params.id, 10));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
