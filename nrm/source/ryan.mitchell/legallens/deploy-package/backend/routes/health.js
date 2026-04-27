/**
 * GET /api/health — service health check
 */
import { config } from '../config.js';
export function healthRoute(_req, res) {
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
//# sourceMappingURL=health.js.map