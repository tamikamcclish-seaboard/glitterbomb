import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService.js';
import { KeyringService } from '../services/KeyringService.js';
import { authGuard } from '../middleware/authGuard.js';

export const authRouter = Router();

// POST /api/auth/validate
authRouter.post('/validate', async (req: Request, res: Response, next: NextFunction) => {
  const { key, rememberOnDevice } = req.body as { key?: string; rememberOnDevice?: boolean };
  if (!key || typeof key !== 'string' || !key.trim()) {
    res.status(400).json({ error: 'key is required', code: 'MISSING_KEY' });
    return;
  }
  try {
    const result = await AuthService.validate(key.trim());
    if (!result.valid) {
      res.status(401).json({ error: 'Invalid API key', code: 'INVALID_KEY', masked: result.masked });
      return;
    }
    if (rememberOnDevice && KeyringService.isAvailable()) {
      await KeyringService.saveKey(key.trim());
    }
    res.json({ ...result, source: 'manual' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/load-from-keyring
authRouter.get('/load-from-keyring', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!KeyringService.isAvailable()) {
      res.status(503).json({ error: 'OS keyring not available', code: 'KEYRING_UNAVAILABLE' });
      return;
    }
    const rawKey = await KeyringService.loadKey();
    if (!rawKey) {
      res.status(404).json({ error: 'No key stored in credential store', code: 'NO_KEYRING_KEY' });
      return;
    }
    const result = await AuthService.validate(rawKey);
    if (!result.valid) {
      res.status(401).json({ error: 'Stored key is no longer valid', code: 'INVALID_KEY' });
      return;
    }
    res.json({ ...result, source: 'keyring' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/save-to-keyring  (requires valid in-memory key)
authRouter.post('/save-to-keyring', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = AuthService.getKey();
    await KeyringService.saveKey(key);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/clear-from-keyring
authRouter.delete('/clear-from-keyring', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (KeyringService.isAvailable()) {
      await KeyringService.deleteKey();
    }
    AuthService.clearKey();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
