import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function getUploadDir(): string {
  const uploadDir = path.resolve(__dirname, '../../../data/uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
}

export function getOutputDir(): string {
  const outputDir = path.resolve(__dirname, '../../../data/outputs');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  return outputDir;
}

export function getSafeFilename(originalName: string): string {
  return originalName
    .replace(/[^a-z0-9._-]/gi, '_')
    .replace(/_+/g, '_')
    .toLowerCase();
}

export function getTemporaryFilePath(ext = '.vdx'): string {
  const outputDir = getOutputDir();
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return path.join(outputDir, `diagram_${timestamp}_${random}${ext}`);
}

export function cleanupFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`✓ Cleaned up file: ${filePath}`);
    }
  } catch (error) {
    console.error(`⚠️  Failed to cleanup file ${filePath}:`, error);
  }
}
