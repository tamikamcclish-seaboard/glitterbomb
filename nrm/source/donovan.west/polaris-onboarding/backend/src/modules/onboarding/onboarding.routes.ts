/**
 * @module onboarding-routes
 * Express routes for onboarding request submission and history.
 */
import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { OnboardingService } from './onboarding.service.js';
import { AppError } from '../../middleware/error.middleware.js';

export function createOnboardingRouter(service: OnboardingService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/v1/onboarding-requests:
   *   get:
   *     summary: List all onboarding requests (history)
   *     tags: [Onboarding]
   *     responses:
   *       200:
   *         description: List of onboarding requests
   */
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requests = await service.getAll();
      res.json(requests);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/onboarding-requests/pending:
   *   get:
   *     summary: List pending requests assigned to the current user as approver
   *     tags: [Onboarding]
   *     responses:
   *       200:
   *         description: List of pending onboarding requests
   */
  router.get('/pending', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = req.user?.email || '';
      const requests = await service.getPendingForApprover(email);
      res.json(requests);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/onboarding-requests/deny/{token}:
   *   post:
   *     summary: Deny an onboarding request
   *     tags: [Onboarding]
   *     parameters:
   *       - in: path
   *         name: token
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: The denied onboarding request
   */
  router.post('/deny/:token', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = req.user?.email || '';
      const result = await service.deny(req.params.token, email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/onboarding-requests/approve-auth/{token}:
   *   post:
   *     summary: Approve an onboarding request (authenticated, uses logged-in user's email)
   *     tags: [Onboarding]
   *     parameters:
   *       - in: path
   *         name: token
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: The approved onboarding request
   */
  router.post('/approve-auth/:token', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = req.user?.email || '';
      const result = await service.approve(req.params.token, email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  /**
   * @openapi
   * /api/v1/onboarding-requests:
   *   post:
   *     summary: Submit a new onboarding request
   *     tags: [Onboarding]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateOnboardingRequest'
   *     responses:
   *       201:
   *         description: Onboarding request submitted
   *       400:
   *         description: Validation error
   */
  router.post(
    '/',
    [
      body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required')
        .isLength({ max: 100 })
        .withMessage('First name must be 100 characters or less'),
      body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required')
        .isLength({ max: 100 })
        .withMessage('Last name must be 100 characters or less'),
      body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Must be a valid email address'),
      body('phone')
        .trim()
        .notEmpty()
        .withMessage('Phone number is required')
        .isLength({ max: 20 })
        .withMessage('Phone must be 20 characters or less'),
      body('locations')
        .optional({ values: 'falsy' })
        .isLength({ max: 2000 })
        .withMessage('Locations must be 2000 characters or less'),
      body('contractCompanyName')
        .optional({ values: 'falsy' })
        .isLength({ max: 200 })
        .withMessage('Contract company name must be 200 characters or less'),
      body('securityGroupId')
        .notEmpty()
        .withMessage('Security group is required')
        .isInt({ min: 1 })
        .withMessage('Security group must be a valid ID'),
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

        // Get the authenticated user's email
        const userEmail =
          req.user?.email ||
          'unknown@seaboardfoods.com';

        const result = await service.submit(req.body, userEmail);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

/**
 * Public router for approval endpoints — no auth middleware required.
 * Mounted separately in app.ts without requireAuth.
 */
export function createApproveRouter(service: OnboardingService): Router {
  const router = Router();

  router.get('/approve/:token', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request = await service.getByToken(req.params.token);
      res.json(request);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/approve/:token',
    [
      body('approverEmail')
        .trim()
        .notEmpty()
        .withMessage('Approver email is required')
        .isEmail()
        .withMessage('Must be a valid email address'),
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
        const result = await service.approve(req.params.token, req.body.approverEmail);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

