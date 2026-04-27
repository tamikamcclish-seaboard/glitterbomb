import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService.js';

export function authGuard(req: Request, res: Response, next: NextFunction): void {
  if (process.env.DEMO_MODE === 'true') {
    next();
    return;
  }
  if (!AuthService.hasKey()) {
    res.status(401).json({ error: 'No API key configured', code: 'NO_KEY' });
    return;
  }
  next();
}
