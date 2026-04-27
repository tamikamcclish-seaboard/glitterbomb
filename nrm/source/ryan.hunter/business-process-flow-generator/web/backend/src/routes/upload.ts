import type { Router, Request, Response } from 'express';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { getUploadDir, getTemporaryFilePath, getSafeFilename } from '../services/fileHandler';
import { callPythonCli, generateMockDiagram } from '../services/pythonCli';
import { createDiagram } from '../services/database';
import { sendError } from '../utils/errorHandler';
import fs from 'fs';

const upload = multer({
  dest: getUploadDir(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

export function setupUploadRoute(router: Router): void {
  router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const diagramId = uuid();
      const inputPreview = req.file.originalname;
      const outputPath = getTemporaryFilePath('.vdx');

      console.log(`📄 Processing upload: ${req.file.originalname} (${req.file.size} bytes)`);

      // Call Python CLI
      const result = await callPythonCli({
        inputType: 'upload',
        inputPath: req.file.path,
        outputPath,
        provider: process.env.LLM_PROVIDER || 'none',
      });

      let diagramSvg: string;
      let diagramVdx: Buffer | undefined;

      if (result.success) {
        // Read generated .vdx file
        diagramVdx = fs.readFileSync(outputPath);
        // Generate preview SVG
        const fileContent = req.file.path ? fs.readFileSync(req.file.path, 'utf-8') : '';
        diagramSvg = await generateMockDiagram(fileContent);
      } else {
        throw new Error(result.error || 'Failed to process file');
      }

      // Store in database
      createDiagram({
        id: diagramId,
        inputType: 'upload',
        inputPreview,
        diagramSvg,
        diagramVdx: diagramVdx || null,
      });

      // Cleanup source file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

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
