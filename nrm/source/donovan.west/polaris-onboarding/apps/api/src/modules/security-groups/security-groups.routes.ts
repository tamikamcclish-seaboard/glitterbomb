/**
 * @module security-groups-routes
 * Express routes for security group CRUD operations.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { SecurityGroupsService } from './security-groups.service.js';
import { AppError } from '../../middleware/error.middleware.js';

export function createSecurityGroupsRouter(
  service: SecurityGroupsService
): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/security-groups:
   *   get:
   *     summary: List all security groups with approvers
   *     tags: [Security Groups]
   *     responses:
   *       200:
   *         description: List of security groups
   */
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const groups = await service.getAll();
      res.json(groups);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/security-groups:
   *   post:
   *     summary: Create a new security group
   *     tags: [Security Groups]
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
   *         description: Created security group
   */
  router.post(
    '/',
    body('domainId').isInt({ min: 1 }).withMessage('Domain ID is required'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', errors.array().map((e: any) => ({ field: e.path, message: e.msg })));
        }
        const group = await service.create(req.body.domainId, req.body.name);
        res.status(201).json(group);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/security-groups/{id}:
   *   put:
   *     summary: Update a security group name
   *     tags: [Security Groups]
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
   *             required: [name]
   *             properties:
   *               name:
   *                 type: string
   *     responses:
   *       200:
   *         description: Updated security group
   */
  router.put(
    '/:id',
    param('id').isInt().toInt(),
    body('name').trim().notEmpty().withMessage('Name is required'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', errors.array().map((e: any) => ({ field: e.path, message: e.msg })));
        }
        const group = await service.update(Number(req.params.id), req.body.name);
        res.json(group);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/security-groups/{id}:
   *   delete:
   *     summary: Delete a security group
   *     tags: [Security Groups]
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

  /**
   * @openapi
   * /api/v1/security-groups/{id}/approvers:
   *   post:
   *     summary: Add an approver to a security group
   *     tags: [Security Groups]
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
   *             required: [email]
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *     responses:
   *       201:
   *         description: Added approver
   */
  router.post(
    '/:id/approvers',
    param('id').isInt().toInt(),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', errors.array().map((e: any) => ({ field: e.path, message: e.msg })));
        }
        const approver = await service.addApprover(
          Number(req.params.id),
          req.body.email
        );
        res.status(201).json(approver);
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * @openapi
   * /api/v1/security-groups/{id}/approvers/{approverId}:
   *   delete:
   *     summary: Remove an approver from a security group
   *     tags: [Security Groups]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *       - in: path
   *         name: approverId
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       204:
   *         description: Removed
   */
  router.delete(
    '/:id/approvers/:approverId',
    param('id').isInt().toInt(),
    param('approverId').isInt().toInt(),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await service.removeApprover(
          Number(req.params.id),
          Number(req.params.approverId)
        );
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
