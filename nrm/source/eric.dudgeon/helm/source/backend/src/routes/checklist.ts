import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const prisma = new PrismaClient();
const router = Router();

/** PATCH /api/investments/:id/checklist/:itemId/toggle — Toggle a checklist item */
router.patch('/api/investments/:id/checklist/:itemId/toggle', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    const itemId = parseInt(req.params.itemId as string);
    if (isNaN(investmentId) || isNaN(itemId)) {
      res.status(400).json({ error: 'Invalid investment or item ID' });
      return;
    }

    const item = await prisma.investmentChecklistItem.findFirst({
      where: { id: itemId, investmentId },
    });
    if (!item) {
      res.status(404).json({ error: 'Checklist item not found' });
      return;
    }

    const nowChecked = !item.isChecked;
    const updated = await prisma.investmentChecklistItem.update({
      where: { id: itemId },
      data: {
        isChecked: nowChecked,
        checkedById: nowChecked ? req.helmUser!.id : null,
        checkedAt: nowChecked ? new Date() : null,
      },
      include: {
        checkedBy: { select: { firstName: true, lastName: true } },
      },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/** POST /api/investments/:id/checklist — Create a new checklist item */
router.post('/api/investments/:id/checklist', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { label, sortOrder } = req.body;
    if (!label || typeof label !== 'string' || label.trim().length === 0) {
      res.status(400).json({ error: 'Label is required' });
      return;
    }
    if (label.length > 200) {
      res.status(400).json({ error: 'Label must be 200 characters or less' });
      return;
    }

    // Verify investment exists
    const investment = await prisma.investment.findUnique({ where: { id: investmentId } });
    if (!investment) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    const item = await prisma.investmentChecklistItem.create({
      data: {
        investmentId,
        label: label.trim(),
        sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      },
    });

    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/** DELETE /api/investments/:id/checklist/:itemId — Delete a checklist item (admin only) */
router.delete('/api/investments/:id/checklist/:itemId', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    const itemId = parseInt(req.params.itemId as string);
    if (isNaN(investmentId) || isNaN(itemId)) {
      res.status(400).json({ error: 'Invalid investment or item ID' });
      return;
    }

    const item = await prisma.investmentChecklistItem.findFirst({
      where: { id: itemId, investmentId },
    });
    if (!item) {
      res.status(404).json({ error: 'Checklist item not found' });
      return;
    }

    await prisma.investmentChecklistItem.delete({ where: { id: itemId } });
    res.status(204).send();
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
