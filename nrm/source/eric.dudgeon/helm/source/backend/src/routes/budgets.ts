import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { segmentFilter } from '../middleware/visibility';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

/** Convert Prisma Decimal fields to numbers for JSON serialization. */
function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

/** Map a budget record, converting all Decimal fields to numbers. */
function serializeBudget(budget: any): any {
  const decimalFields = ['totalAmount', 'allocatedAmount', 'spentAmount'];
  const result = { ...budget };
  for (const field of decimalFields) {
    if (field in result) {
      result[field] = decimalToNumber(result[field]);
    }
  }
  if (result.lineItems) {
    result.lineItems = result.lineItems.map((li: any) => ({
      ...li,
      amount: decimalToNumber(li.amount),
      spent: decimalToNumber(li.spent),
    }));
  }
  if (result.investments) {
    result.investments = result.investments.map((inv: any) => {
      const copy = { ...inv };
      for (const f of ['requestedAmount', 'budgetedAmount', 'approvedAmount', 'spentAmount', 'forecastAmount']) {
        if (f in copy) copy[f] = decimalToNumber(copy[f]);
      }
      return copy;
    });
  }
  return result;
}

/**
 * Build a map of segmentId → top-level ancestor segment from a flat list.
 */
function buildTopLevelMap(segments: Array<{ id: number; name: string; code: string; parentId: number | null }>) {
  const byId = new Map(segments.map(s => [s.id, s]));

  function findTopLevel(id: number): { id: number; name: string; code: string } {
    const seg = byId.get(id);
    if (!seg) return { id, name: 'Unknown', code: '?' };
    if (seg.parentId == null) return { id: seg.id, name: seg.name, code: seg.code };
    return findTopLevel(seg.parentId);
  }

  const topLevelMap = new Map<number, { id: number; name: string; code: string }>();
  for (const seg of segments) {
    topLevelMap.set(seg.id, findTopLevel(seg.id));
  }
  return topLevelMap;
}

const VALID_BUDGET_STATUSES = ['draft', 'active', 'closed'] as const;

// ─── Routes ───

/**
 * GET /api/budgets/summary — Aggregate investment data by top-level segment.
 * Must be mounted BEFORE /:id to avoid param collision.
 */
router.get('/api/budgets/summary', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = parseInt(req.query.fiscalYear as string);
    if (isNaN(fiscalYear)) {
      res.status(400).json({ error: 'fiscalYear query parameter is required' });
      return;
    }

    const segmentId = req.query.segmentId ? parseInt(req.query.segmentId as string) : undefined;

    const where: Prisma.InvestmentWhereInput = {
      ...segmentFilter(req),
      fiscalYear,
      ...(segmentId ? { segmentId } : {}),
    };

    // Fetch all investments for the fiscal year with segment info
    const investments = await prisma.investment.findMany({
      where,
      select: {
        segmentId: true,
        category: true,
        requestedAmount: true,
        budgetedAmount: true,
        approvedAmount: true,
        spentAmount: true,
        forecastAmount: true,
      },
    });

    // Load all segments to build top-level parent map
    const allSegments = await prisma.segment.findMany({
      select: { id: true, name: true, code: true, parentId: true },
    });
    const topLevelMap = buildTopLevelMap(allSegments);

    // Aggregate by top-level segment
    const segmentAgg = new Map<number, {
      segmentId: number; segmentName: string;
      budgeted: number; approved: number; actual: number; forecast: number; count: number;
    }>();

    const categoryAgg = new Map<string, {
      category: string; budgeted: number; approved: number; actual: number; count: number;
    }>();

    const totals = { budgeted: 0, approved: 0, actual: 0, forecast: 0, count: 0 };

    for (const inv of investments) {
      const topLevel = topLevelMap.get(inv.segmentId) ?? { id: inv.segmentId, name: 'Unknown' };
      const budgeted = Number(inv.budgetedAmount ?? inv.requestedAmount ?? 0);
      const approved = Number(inv.approvedAmount ?? 0);
      const actual = Number(inv.spentAmount ?? 0);
      const forecast = Number(inv.forecastAmount ?? 0);

      // Segment aggregation
      if (!segmentAgg.has(topLevel.id)) {
        segmentAgg.set(topLevel.id, {
          segmentId: topLevel.id, segmentName: topLevel.name,
          budgeted: 0, approved: 0, actual: 0, forecast: 0, count: 0,
        });
      }
      const seg = segmentAgg.get(topLevel.id)!;
      seg.budgeted += budgeted;
      seg.approved += approved;
      seg.actual += actual;
      seg.forecast += forecast;
      seg.count += 1;

      // Category aggregation
      const cat = inv.category ?? 'Uncategorized';
      if (!categoryAgg.has(cat)) {
        categoryAgg.set(cat, { category: cat, budgeted: 0, approved: 0, actual: 0, count: 0 });
      }
      const catEntry = categoryAgg.get(cat)!;
      catEntry.budgeted += budgeted;
      catEntry.approved += approved;
      catEntry.actual += actual;
      catEntry.count += 1;

      // Totals
      totals.budgeted += budgeted;
      totals.approved += approved;
      totals.actual += actual;
      totals.forecast += forecast;
      totals.count += 1;
    }

    res.json({
      segments: Array.from(segmentAgg.values()),
      categories: Array.from(categoryAgg.values()),
      totals,
    });
  } catch (err) {
    console.error('Budget summary error:', err);
    res.status(500).json({ error: 'Failed to load budget summary' });
  }
});

/**
 * GET /api/budgets — List budgets with optional filters.
 */
router.get('/api/budgets', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = req.query.fiscalYear ? parseInt(req.query.fiscalYear as string) : undefined;
    const segmentId = req.query.segmentId ? parseInt(req.query.segmentId as string) : undefined;

    const where: Prisma.BudgetWhereInput = {
      ...segmentFilter(req),
      ...(fiscalYear ? { fiscalYear } : {}),
      ...(segmentId ? { segmentId } : {}),
    };

    const budgets = await prisma.budget.findMany({
      where,
      include: {
        segment: { select: { id: true, name: true, code: true } },
        _count: { select: { investments: true } },
      },
      orderBy: [{ fiscalYear: 'desc' }, { name: 'asc' }],
    });

    res.json(budgets.map(serializeBudget));
  } catch (err) {
    console.error('List budgets error:', err);
    res.status(500).json({ error: 'Failed to load budgets' });
  }
});

/**
 * GET /api/budgets/:id — Get a single budget with line items and linked investments.
 */
router.get('/api/budgets/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid budget ID' }); return; }

    const budget = await prisma.budget.findUnique({
      where: { id },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        lineItems: true,
        investments: {
          select: {
            id: true, arNumber: true, title: true, status: true, category: true,
            requestedAmount: true, approvedAmount: true, spentAmount: true,
            forecastAmount: true, budgetedAmount: true,
          },
        },
      },
    });

    if (!budget) { res.status(404).json({ error: 'Budget not found' }); return; }

    res.json(serializeBudget(budget));
  } catch (err) {
    console.error('Get budget error:', err);
    res.status(500).json({ error: 'Failed to load budget' });
  }
});

/**
 * POST /api/budgets — Create a new budget (ADMIN/FINANCE only).
 */
router.post('/api/budgets', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.helmUser!;
    const isPrivileged = user.role === 'ADMIN' || user.systemAdmin || user.role === 'FINANCE';
    if (!isPrivileged) {
      res.status(403).json({ error: 'Only ADMIN or FINANCE users can create budgets' });
      return;
    }

    const { name, segmentId, fiscalYear, totalAmount, notes, lineItems } = req.body;

    if (!name || !segmentId || !fiscalYear || totalAmount == null) {
      res.status(400).json({ error: 'name, segmentId, fiscalYear, and totalAmount are required' });
      return;
    }

    const budget = await prisma.$transaction(async (tx) => {
      const created = await tx.budget.create({
        data: {
          name: String(name),
          segmentId: Number(segmentId),
          fiscalYear: Number(fiscalYear),
          totalAmount: new Prisma.Decimal(totalAmount),
          notes: notes ? String(notes) : null,
        },
      });

      if (lineItems && Array.isArray(lineItems) && lineItems.length > 0) {
        await tx.budgetLineItem.createMany({
          data: lineItems.map((li: any) => ({
            budgetId: created.id,
            category: String(li.category),
            description: li.description ? String(li.description) : null,
            amount: new Prisma.Decimal(li.amount),
          })),
        });
      }

      return tx.budget.findUnique({
        where: { id: created.id },
        include: {
          segment: { select: { id: true, name: true, code: true } },
          lineItems: true,
        },
      });
    });

    res.status(201).json(serializeBudget(budget));
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'A budget already exists for this segment and fiscal year' });
      return;
    }
    console.error('Create budget error:', err);
    res.status(500).json({ error: 'Failed to create budget' });
  }
});

/**
 * PUT /api/budgets/:id — Update a budget (ADMIN/FINANCE only).
 */
router.put('/api/budgets/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.helmUser!;
    const isPrivileged = user.role === 'ADMIN' || user.systemAdmin || user.role === 'FINANCE';
    if (!isPrivileged) {
      res.status(403).json({ error: 'Only ADMIN or FINANCE users can update budgets' });
      return;
    }

    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid budget ID' }); return; }

    const existing = await prisma.budget.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Budget not found' }); return; }

    const { name, totalAmount, notes, status } = req.body;

    const data: Prisma.BudgetUpdateInput = {};
    if (name !== undefined) data.name = String(name);
    if (totalAmount !== undefined) data.totalAmount = new Prisma.Decimal(totalAmount);
    if (notes !== undefined) data.notes = notes ? String(notes) : null;
    if (status !== undefined) {
      if (!VALID_BUDGET_STATUSES.includes(status)) {
        res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_BUDGET_STATUSES.join(', ')}` });
        return;
      }
      data.status = status;
    }

    const updated = await prisma.budget.update({
      where: { id },
      data,
      include: {
        segment: { select: { id: true, name: true, code: true } },
        lineItems: true,
      },
    });

    res.json(serializeBudget(updated));
  } catch (err) {
    console.error('Update budget error:', err);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

/**
 * DELETE /api/budgets/:id — Delete a budget (ADMIN only, draft status only).
 */
router.delete('/api/budgets/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.helmUser!;
    const isAdmin = user.role === 'ADMIN' || user.systemAdmin;
    if (!isAdmin) {
      res.status(403).json({ error: 'Only ADMIN users can delete budgets' });
      return;
    }

    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid budget ID' }); return; }

    const existing = await prisma.budget.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Budget not found' }); return; }

    if (existing.status !== 'draft') {
      res.status(409).json({ error: 'Only draft budgets can be deleted' });
      return;
    }

    await prisma.$transaction([
      prisma.budgetLineItem.deleteMany({ where: { budgetId: id } }),
      prisma.budget.delete({ where: { id } }),
    ]);

    res.status(204).send();
  } catch (err) {
    console.error('Delete budget error:', err);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

export default router;
