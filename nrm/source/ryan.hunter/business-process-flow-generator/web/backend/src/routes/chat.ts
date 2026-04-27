import type { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { callPythonCli, generateMockDiagram } from '../services/pythonCli';
import { createDiagram } from '../services/database';
import { sendError } from '../utils/errorHandler';
import { getTemporaryFilePath } from '../services/fileHandler';
import fs from 'fs';

export function setupChatRoute(router: Router): void {
  router.post('/chat', async (req: Request, res: Response) => {
    try {
      const { description } = req.body as { description?: string };

      if (!description || typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ error: 'Description cannot be empty' });
      }

      if (description.length > 1000) {
        return res.status(400).json({ error: 'Description exceeds 1,000 character limit' });
      }

      const diagramId = uuid();
      const inputPreview = description.substring(0, 100);
      const outputPath = getTemporaryFilePath('.vdx');

      console.log(`💬 Processing chat description (${description.length} chars)`);

      // Call Python CLI with chat mode
      const result = await callPythonCli({
        inputType: 'chat',
        inputText: description,
        outputPath,
        provider: process.env.LLM_PROVIDER || 'none',
      });

      let diagramSvg: string;
      let diagramVdx: Buffer | undefined;

      if (result.success) {
        // Read generated .vdx file
        diagramVdx = fs.readFileSync(outputPath);
        // Generate preview SVG
        diagramSvg = await generateMockDiagram(description);
      } else {
        throw new Error(result.error || 'Failed to process chat input');
      }

      // Store in database
      createDiagram({
        id: diagramId,
        inputType: 'chat',
        inputPreview,
        diagramSvg,
        diagramVdx: diagramVdx || null,
      });

      res.json({
        success: true,
        diagramId,
        diagramSvg,
        diagramVdx: undefined, // Don't send full VDX in preview response
      });
    } catch (error) {
      sendError(res, error);
    }
  });
}
