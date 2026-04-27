/**
 * GET /api/health — service health check
 */

import { Request, Response } from 'express';
import { config } from '../config.js';

export function healthRoute(_req: Request, res: Response): void {
  res.json({
    status: 'ok',
    version: '0.2.0',
    mode: 'local',
    timestamp: new Date().toISOString(),
    services: {
      anthropic: config.anthropic.apiKey ? 'configured' : 'NOT CONFIGURED — set ANTHROPIC_API_KEY in .env',
      model: config.anthropic.model,
      storage: 'json-file',
    },
  });
}
