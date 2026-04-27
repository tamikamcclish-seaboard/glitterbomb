/**
 * @module allowed-users-routes
 * Express routes for managing the allowed users list.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { AllowedUsersService } from './allowed-users.service.js';
import { AppError } from '../../middleware/error.middleware.js';

export function createAllowedUsersRouter(service: AllowedUsersService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/allowed-users/me:
   *   get:
   *     summary: Check if the current user is allowed and return admin status
   *     tags: [Allowed Users]
   *     responses:
   *       200:
   *         description: User is allowed
   *       403:
   *         description: User is not allowed
   */
  router.get('/me', (req: Request, res: Response) => {
    // If this route is reached, the auth middleware already verified the user
    res.json({ allowed: true, isAdmin: req.user?.isAdmin ?? false });
  });

  /**
   * @openapi
   * /api/v1/allowed-users:
   *   get:
   *     summary: List all allowed users
   *     tags: [Allowed Users]
   *     responses:
   *       200:
   *         description: List of allowed users
   */
  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await service.getAll();
      res.json(users);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/allowed-users:
   *   post:
   *     summary: Add an allowed user
   *     tags: [Allowed Users]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [email]
   *             properties:
   *               email:
   *                 type: string
   *               name:
   *                 type: string
   *     responses:
   *       201:
   *         description: User added
   *       400:
   *         description: Validation error
   */
  router.post(
    '/',
    [
      body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Must be a valid email address'),
      body('name')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Name must be 200 characters or less'),
      body('isAdmin')
        .optional()
        .isBoolean()
        .withMessage('isAdmin must be a boolean'),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Invalid input',
            errors.array().map((e: any) => ({ field: e.path, message: e.msg }))
          );
        }

        const isAdmin = req.body.isAdmin !== undefined ? req.body.isAdmin : true;
        const user = await service.add(req.body.email, req.body.name || '', isAdmin);
        res.status(201).json(user);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/allowed-users/{id}/admin:
   *   patch:
   *     summary: Toggle admin status
   *     tags: [Allowed Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [isAdmin]
   *             properties:
   *               isAdmin:
   *                 type: boolean
   *     responses:
   *       204:
   *         description: Updated
   */
  router.patch(
    '/:id/admin',
    [
      param('id').isInt().toInt(),
      body('isAdmin').isBoolean().withMessage('isAdmin is required and must be a boolean'),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Invalid input',
            errors.array().map((e: any) => ({ field: e.path, message: e.msg }))
          );
        }
        await service.updateAdmin(Number(req.params.id), req.body.isAdmin);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/allowed-users/{id}:
   *   delete:
   *     summary: Remove an allowed user
   *     tags: [Allowed Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       204:
   *         description: Deleted
   */
  router.delete(
    '/:id',
    param('id').isInt().toInt(),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await service.delete(Number(req.params.id));
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
