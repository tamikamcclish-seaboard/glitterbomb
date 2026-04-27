import type { Router, Request, Response } from 'express';
import { listDiagrams } from '../services/database';
import { sendError } from '../utils/errorHandler';

export function setupDiagramsRoute(router: Router): void {
  router.get('/diagrams', async (req: Request, res: Response) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
      const diagrams = listDiagrams(limit);

      const result = diagrams.map((d) => ({
        id: d.id,
        inputType: d.inputType,
        inputPreview: d.inputPreview,
        createdAt: d.createdAt,
        diagramSvg: d.diagramSvg,
      }));

      res.json({
        success: true,
        diagrams: result,
      });
    } catch (error) {
      sendError(res, error);
    }
  });
}
