import { Router } from 'express';
import { AuthService } from '../services/AuthService.js';

export const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    demoMode: process.env.DEMO_MODE === 'true',
    keyLoaded: AuthService.hasKey(),
  });
});
