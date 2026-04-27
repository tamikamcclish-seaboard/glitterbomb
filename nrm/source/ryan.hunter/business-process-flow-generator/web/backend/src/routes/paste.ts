import type { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { callPythonCli, generateMockDiagram } from '../services/pythonCli';
import { createDiagram } from '../services/database';
import { sendError } from '../utils/errorHandler';
import { getTemporaryFilePath } from '../services/fileHandler';
import fs from 'fs';

export function setupPasteRoute(router: Router): void {
  router.post('/paste', async (req: Request, res: Response) => {
    try {
      const { text } = req.body as { text?: string };

      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text cannot be empty' });
      }

      if (text.length > 5000) {
        return res.status(400).json({ error: 'Text exceeds 5,000 character limit' });
      }

      const diagramId = uuid();
      const inputPreview = text.substring(0, 100);
      const outputPath = getTemporaryFilePath('.vdx');

      console.log(`📋 Processing pasted text (${text.length} chars)`);

      // Call Python CLI
      const result = await callPythonCli({
        inputType: 'paste',
        inputText: text,
        outputPath,
        provider: process.env.LLM_PROVIDER || 'none',
      });

      let diagramSvg: string;
      let diagramVdx: Buffer | undefined;

      if (result.success) {
        // Read generated .vdx file
        diagramVdx = fs.readFileSync(outputPath);
        // Generate preview SVG
        diagramSvg = await generateMockDiagram(text);
      } else {
        throw new Error(result.error || 'Failed to process text');
      }

      // Store in database
      createDiagram({
        id: diagramId,
        inputType: 'paste',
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
