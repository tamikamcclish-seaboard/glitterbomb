/**
 * @module domains-routes
 * Express routes for domain CRUD operations.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { DomainsService } from './domains.service.js';
import { AppError } from '../../middleware/error.middleware.js';

export function createDomainsRouter(service: DomainsService): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await service.getAll());
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/',
    body('name').trim().notEmpty().withMessage('Name is required'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', errors.array().map((e: any) => ({ field: e.path, message: e.msg })));
        }
        const domain = await service.create(req.body.name);
        res.status(201).json(domain);
      } catch (err) {
        next(err);
      }
    }
  );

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
