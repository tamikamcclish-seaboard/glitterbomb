import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

/** GET /api/cost-categories — List all active cost categories */
router.get('/api/cost-categories', requireAuth, async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.costCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    res.json(categories);
  } catch (err) {
    console.error('Failed to fetch cost categories:', err);
    res.status(500).json({ error: 'Failed to fetch cost categories' });
  }
});

/** POST /api/investments/:investmentId/cost-lines — Add a cost line */
router.post('/api/investments/:investmentId/cost-lines', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.investmentId as string);
    if (isNaN(investmentId)) { res.status(400).json({ error: 'Invalid investment ID' }); return; }

    const investment = await prisma.investment.findUnique({ where: { id: investmentId }, select: { id: true } });
    if (!investment) { res.status(404).json({ error: 'Investment not found' }); return; }

    const { costCategoryId, description, budgetedAmount, approvedAmount, actualAmount, forecastAmount, vendor } = req.body;

    if (budgetedAmount == null || typeof budgetedAmount !== 'number') {
      res.status(400).json({ error: 'budgetedAmount is required and must be a number' }); return;
    }

    const costLine = await prisma.investmentCostLine.create({
      data: {
        investmentId,
        costCategoryId: costCategoryId || null,
        description: description?.trim() || null,
        budgetedAmount,
        approvedAmount: approvedAmount ?? null,
        actualAmount: actualAmount ?? 0,
        forecastAmount: forecastAmount ?? null,
        vendor: vendor?.trim() || null,
      },
      include: { costCategory: true },
    });

    res.status(201).json(serializeCostLine(costLine));
  } catch (err) {
    console.error('Failed to create cost line:', err);
    res.status(500).json({ error: 'Failed to create cost line' });
  }
});

/** PUT /api/cost-lines/:id — Update a cost line */
router.put('/api/cost-lines/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid cost line ID' }); return; }

    const existing = await prisma.investmentCostLine.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Cost line not found' }); return; }

    const allowedFields = ['costCategoryId', 'description', 'budgetedAmount', 'approvedAmount', 'actualAmount', 'forecastAmount', 'vendor'];
    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const costLine = await prisma.investmentCostLine.update({
      where: { id },
      data: updateData,
      include: { costCategory: true },
    });

    res.json(serializeCostLine(costLine));
  } catch (err) {
    console.error('Failed to update cost line:', err);
    res.status(500).json({ error: 'Failed to update cost line' });
  }
});

/** DELETE /api/cost-lines/:id — Delete a cost line */
router.delete('/api/cost-lines/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid cost line ID' }); return; }

    const existing = await prisma.investmentCostLine.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Cost line not found' }); return; }

    await prisma.investmentCostLine.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete cost line:', err);
    res.status(500).json({ error: 'Failed to delete cost line' });
  }
});

function serializeCostLine(cl: Record<string, unknown>) {
  const decimalFields = ['budgetedAmount', 'approvedAmount', 'actualAmount', 'forecastAmount'];
  const result = { ...cl };
  for (const field of decimalFields) {
    if (result[field] != null) result[field] = Number(result[field]);
  }
  return result;
}

export default router;
