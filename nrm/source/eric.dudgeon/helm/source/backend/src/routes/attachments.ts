import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();
const router = Router();

// File storage configuration — store in uploads/ directory
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.csv', '.txt', '.png', '.jpg', '.jpeg', '.gif', '.zip'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${ext} is not allowed`));
    }
  },
});

/** POST /api/investments/:investmentId/attachments — Upload file(s) */
router.post('/api/investments/:investmentId/attachments', requireAuth, upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.investmentId as string);
    if (isNaN(investmentId)) { res.status(400).json({ error: 'Invalid investment ID' }); return; }

    const investment = await prisma.investment.findUnique({ where: { id: investmentId }, select: { id: true } });
    if (!investment) { res.status(404).json({ error: 'Investment not found' }); return; }

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) { res.status(400).json({ error: 'No files provided' }); return; }

    const attachmentTypeId = req.body.attachmentTypeId ? parseInt(req.body.attachmentTypeId) : null;

    const attachments = await Promise.all(
      files.map((file) =>
        prisma.investmentAttachment.create({
          data: {
            investmentId,
            uploadedById: req.helmUser!.id,
            originalFilename: file.originalname,
            filename: file.filename,
            contentType: file.mimetype || null,
            fileSize: file.size,
            attachmentTypeId: attachmentTypeId && !isNaN(attachmentTypeId) ? attachmentTypeId : null,
          },
          include: {
            attachmentType: true,
            uploadedBy: { select: { id: true, firstName: true, lastName: true } },
          },
        })
      )
    );

    res.status(201).json(attachments);
  } catch (err: any) {
    if (err.message?.includes('File type')) {
      res.status(400).json({ error: err.message });
      return;
    }
    console.error('Failed to upload attachments:', err);
    res.status(500).json({ error: 'Failed to upload attachments' });
  }
});

/** GET /api/attachments/:id/download — Download a file */
router.get('/api/attachments/:id/download', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid attachment ID' }); return; }

    const attachment = await prisma.investmentAttachment.findUnique({ where: { id } });
    if (!attachment) { res.status(404).json({ error: 'Attachment not found' }); return; }

    const filePath = path.join(UPLOAD_DIR, attachment.filename);

    // Prevent path traversal
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(UPLOAD_DIR)) { res.status(400).json({ error: 'Invalid file path' }); return; }

    if (!fs.existsSync(resolved)) { res.status(404).json({ error: 'File not found on disk' }); return; }

    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(attachment.originalFilename)}"`);
    if (attachment.contentType) res.setHeader('Content-Type', attachment.contentType);
    res.sendFile(resolved);
  } catch (err) {
    console.error('Failed to download attachment:', err);
    res.status(500).json({ error: 'Failed to download attachment' });
  }
});

/** DELETE /api/attachments/:id — Delete an attachment (owner or admin) */
router.delete('/api/attachments/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid attachment ID' }); return; }

    const attachment = await prisma.investmentAttachment.findUnique({ where: { id } });
    if (!attachment) { res.status(404).json({ error: 'Attachment not found' }); return; }

    const isOwner = attachment.uploadedById === req.helmUser!.id;
    const isAdmin = req.helmUser!.systemAdmin;
    if (!isOwner && !isAdmin) { res.status(403).json({ error: 'Not authorized' }); return; }

    // Delete from disk
    const filePath = path.join(UPLOAD_DIR, attachment.filename);
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(UPLOAD_DIR) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }

    await prisma.investmentAttachment.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete attachment:', err);
    res.status(500).json({ error: 'Failed to delete attachment' });
  }
});

export default router;
