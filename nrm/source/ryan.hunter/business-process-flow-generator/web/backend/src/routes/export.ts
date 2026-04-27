import type { Router, Request, Response } from 'express';
import { getDiagram } from '../services/database';
import { sendError } from '../utils/errorHandler';

export function setupExportRoute(router: Router): void {
  router.post('/export', async (req: Request, res: Response) => {
    try {
      const { diagramId } = req.body as { diagramId?: string };

      if (!diagramId || typeof diagramId !== 'string') {
        return res.status(400).json({ error: 'Diagram ID is required' });
      }

      const diagram = getDiagram(diagramId);
      if (!diagram) {
        return res.status(404).json({ error: 'Diagram not found' });
      }

      if (!diagram.diagramVdx) {
        return res.status(400).json({ error: 'Diagram VDX file not available' });
      }

      // Send as file download
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="diagram-${diagramId}.vdx"`);
      res.send(diagram.diagramVdx);
    } catch (error) {
      sendError(res, error);
    }
  });
}
