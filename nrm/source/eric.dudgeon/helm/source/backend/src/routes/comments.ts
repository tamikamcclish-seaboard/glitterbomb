import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

/** POST /api/investments/:investmentId/comments — Add a comment */
router.post('/api/investments/:investmentId/comments', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.investmentId as string);
    if (isNaN(investmentId)) { res.status(400).json({ error: 'Invalid investment ID' }); return; }

    const { body } = req.body;
    if (!body || typeof body !== 'string' || body.trim().length === 0) {
      res.status(400).json({ error: 'Comment body is required' }); return;
    }
    if (body.trim().length > 5000) {
      res.status(400).json({ error: 'Comment must be 5000 characters or less' }); return;
    }

    // Verify investment exists
    const investment = await prisma.investment.findUnique({ where: { id: investmentId }, select: { id: true } });
    if (!investment) { res.status(404).json({ error: 'Investment not found' }); return; }

    const comment = await prisma.investmentComment.create({
      data: {
        investmentId,
        userId: req.helmUser!.id,
        body: body.trim(),
        isSystem: false,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    res.status(201).json(comment);
  } catch (err) {
    console.error('Failed to create comment:', err);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

/** DELETE /api/investments/:investmentId/comments/:commentId — Delete own comment (non-system only) */
router.delete('/api/investments/:investmentId/comments/:commentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params.commentId as string);
    if (isNaN(commentId)) { res.status(400).json({ error: 'Invalid comment ID' }); return; }

    const comment = await prisma.investmentComment.findUnique({ where: { id: commentId } });
    if (!comment) { res.status(404).json({ error: 'Comment not found' }); return; }
    if (comment.isSystem) { res.status(403).json({ error: 'Cannot delete system comments' }); return; }

    const isOwner = comment.userId === req.helmUser!.id;
    const isAdmin = req.helmUser!.systemAdmin;
    if (!isOwner && !isAdmin) { res.status(403).json({ error: 'Not authorized' }); return; }

    await prisma.investmentComment.delete({ where: { id: commentId } });
    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete comment:', err);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

export default router;
