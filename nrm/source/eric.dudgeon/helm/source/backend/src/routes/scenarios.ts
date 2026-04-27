import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/roles';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

/** Convert Prisma Decimal to number for JSON serialization. */
function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

/** Get the effective amount for a scenario item. */
function effectiveAmount(item: {
  action: string;
  modifiedAmount: Prisma.Decimal | null;
  investment: { budgetedAmount: Prisma.Decimal | null; requestedAmount: Prisma.Decimal | null };
}): number {
  if (item.action === 'EXCLUDE') return 0;
  if (item.action === 'MODIFY' && item.modifiedAmount != null) return Number(item.modifiedAmount);
  return Number(item.investment.budgetedAmount ?? item.investment.requestedAmount ?? 0);
}

// ─── Routes ───

/**
 * GET /api/scenarios — List user's scenarios.
 */
router.get(
  '/api/scenarios',
  requireAuth,
  requireRole('ADMIN', 'FINANCE'),
  async (req: Request, res: Response) => {
    try {
      const scenarios = await prisma.scenario.findMany({
        where: { createdById: req.helmUser!.id },
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              investment: {
                select: { budgetedAmount: true, requestedAmount: true },
              },
            },
          },
        },
      });

      const result = scenarios.map((s) => {
        const includedItems = s.items.filter((i) => i.action !== 'EXCLUDE');
        const totalIncluded = s.items.reduce((sum, item) => sum + effectiveAmount(item), 0);
        return {
          id: s.id,
          name: s.name,
          description: s.description,
          fiscalYear: s.fiscalYear,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          itemCount: s.items.length,
          includedCount: includedItems.length,
          totalIncluded,
        };
      });

      res.json(result);
    } catch (err) {
      console.error('Failed to list scenarios:', err);
      res.status(500).json({ error: 'Failed to list scenarios' });
    }
  },
);

/**
 * GET /api/scenarios/compare?a=:idA&b=:idB — Compare two scenarios side-by-side.
 * Must be before /:id to avoid param collision.
 */
router.get('/api/scenarios/compare', requireAuth, async (req: Request, res: Response) => {
  try {
    const idA = parseInt(req.query.a as string);
    const idB = parseInt(req.query.b as string);
    if (isNaN(idA) || isNaN(idB)) {
      res.status(400).json({ error: 'Query params a and b are required (scenario IDs)' });
      return;
    }

    const [scenarioA, scenarioB] = await Promise.all([
      prisma.scenario.findUnique({
        where: { id: idA },
        include: {
          items: {
            include: {
              investment: {
                select: {
                  budgetedAmount: true,
                  requestedAmount: true,
                  segment: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.scenario.findUnique({
        where: { id: idB },
        include: {
          items: {
            include: {
              investment: {
                select: {
                  budgetedAmount: true,
                  requestedAmount: true,
                  segment: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    if (!scenarioA || !scenarioB) {
      res.status(404).json({ error: 'One or both scenarios not found' });
      return;
    }

    // Build segment totals for each scenario
    const segmentTotalsA = new Map<string, number>();
    const segmentTotalsB = new Map<string, number>();

    for (const item of scenarioA.items) {
      const seg = item.investment.segment?.name ?? 'Unassigned';
      segmentTotalsA.set(seg, (segmentTotalsA.get(seg) ?? 0) + effectiveAmount(item));
    }
    for (const item of scenarioB.items) {
      const seg = item.investment.segment?.name ?? 'Unassigned';
      segmentTotalsB.set(seg, (segmentTotalsB.get(seg) ?? 0) + effectiveAmount(item));
    }

    const allSegments = new Set([...segmentTotalsA.keys(), ...segmentTotalsB.keys()]);
    const segments = [...allSegments].sort().map((seg) => {
      const a = segmentTotalsA.get(seg) ?? 0;
      const b = segmentTotalsB.get(seg) ?? 0;
      return { segment: seg, a, b, diff: b - a };
    });

    const totalA = [...segmentTotalsA.values()].reduce((s, v) => s + v, 0);
    const totalB = [...segmentTotalsB.values()].reduce((s, v) => s + v, 0);

    res.json({
      scenarioA: { id: scenarioA.id, name: scenarioA.name, total: totalA },
      scenarioB: { id: scenarioB.id, name: scenarioB.name, total: totalB },
      segments,
    });
  } catch (err) {
    console.error('Failed to compare scenarios:', err);
    res.status(500).json({ error: 'Failed to compare scenarios' });
  }
});

/**
 * GET /api/scenarios/:id — Get scenario with full details.
 */
router.get('/api/scenarios/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid scenario ID' });
      return;
    }

    const scenario = await prisma.scenario.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        items: {
          include: {
            investment: {
              select: {
                id: true,
                title: true,
                arNumber: true,
                requestedAmount: true,
                budgetedAmount: true,
                status: true,
                category: true,
                segment: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!scenario) {
      res.status(404).json({ error: 'Scenario not found' });
      return;
    }

    // Serialize items with decimal conversion
    const items = scenario.items.map((item) => ({
      id: item.id,
      investmentId: item.investmentId,
      action: item.action,
      modifiedAmount: decimalToNumber(item.modifiedAmount),
      notes: item.notes,
      investment: {
        id: item.investment.id,
        title: item.investment.title,
        arNumber: item.investment.arNumber,
        segment: item.investment.segment?.name ?? null,
        category: item.investment.category,
        requestedAmount: decimalToNumber(item.investment.requestedAmount),
        budgetedAmount: decimalToNumber(item.investment.budgetedAmount),
        status: item.investment.status,
      },
    }));

    // Segment breakdown
    const segmentMap = new Map<
      string,
      { includedTotal: number; excludedTotal: number; includeCount: number; excludeCount: number }
    >();

    for (const item of scenario.items) {
      const seg = item.investment.segment?.name ?? 'Unassigned';
      const entry = segmentMap.get(seg) ?? { includedTotal: 0, excludedTotal: 0, includeCount: 0, excludeCount: 0 };

      const amt = Number(item.investment.budgetedAmount ?? item.investment.requestedAmount ?? 0);

      if (item.action === 'EXCLUDE') {
        entry.excludedTotal += amt;
        entry.excludeCount++;
      } else {
        entry.includedTotal += effectiveAmount(item);
        entry.includeCount++;
      }

      segmentMap.set(seg, entry);
    }

    const segmentBreakdown = [...segmentMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([segment, data]) => ({ segment, ...data }));

    // Computed totals
    const totalIncluded = scenario.items.reduce((sum, item) => sum + effectiveAmount(item), 0);
    const totalExcluded = scenario.items
      .filter((i) => i.action === 'EXCLUDE')
      .reduce((sum, i) => sum + Number(i.investment.budgetedAmount ?? i.investment.requestedAmount ?? 0), 0);

    res.json({
      id: scenario.id,
      name: scenario.name,
      description: scenario.description,
      fiscalYear: scenario.fiscalYear,
      createdBy: scenario.createdBy,
      createdAt: scenario.createdAt,
      updatedAt: scenario.updatedAt,
      items,
      segmentBreakdown,
      totalIncluded,
      totalExcluded,
      itemCount: scenario.items.length,
    });
  } catch (err) {
    console.error('Failed to get scenario:', err);
    res.status(500).json({ error: 'Failed to get scenario' });
  }
});

/**
 * POST /api/scenarios — Create a new scenario.
 */
router.post(
  '/api/scenarios',
  requireAuth,
  requireRole('ADMIN', 'FINANCE'),
  async (req: Request, res: Response) => {
    try {
      const { name, description, fiscalYear, excludeIds } = req.body;

      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({ error: 'name is required' });
        return;
      }
      if (!fiscalYear || typeof fiscalYear !== 'number') {
        res.status(400).json({ error: 'fiscalYear is required and must be a number' });
        return;
      }
      if (excludeIds !== undefined && !Array.isArray(excludeIds)) {
        res.status(400).json({ error: 'excludeIds must be an array of investment IDs' });
        return;
      }

      const excludeSet = new Set<number>(
        Array.isArray(excludeIds) ? excludeIds.filter((id: unknown) => typeof id === 'number') : [],
      );

      // Fetch all investments for the fiscal year
      const investments = await prisma.investment.findMany({
        where: { fiscalYear },
        select: { id: true },
      });

      // Create scenario and items in a transaction
      const scenario = await prisma.$transaction(async (tx) => {
        const created = await tx.scenario.create({
          data: {
            name: name.trim(),
            description: description?.trim() || null,
            fiscalYear,
            createdById: req.helmUser!.id,
          },
        });

        if (investments.length > 0) {
          await tx.scenarioItem.createMany({
            data: investments.map((inv) => ({
              scenarioId: created.id,
              investmentId: inv.id,
              action: excludeSet.has(inv.id) ? 'EXCLUDE' : 'INCLUDE',
            })),
          });
        }

        return tx.scenario.findUnique({
          where: { id: created.id },
          include: {
            _count: { select: { items: true } },
          },
        });
      });

      res.status(201).json(scenario);
    } catch (err) {
      console.error('Failed to create scenario:', err);
      res.status(500).json({ error: 'Failed to create scenario' });
    }
  },
);

/**
 * PUT /api/scenarios/:id — Update scenario metadata.
 */
router.put('/api/scenarios/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid scenario ID' });
      return;
    }

    const scenario = await prisma.scenario.findUnique({ where: { id } });
    if (!scenario) {
      res.status(404).json({ error: 'Scenario not found' });
      return;
    }

    // Owner or system admin
    if (scenario.createdById !== req.helmUser!.id && !req.helmUser!.systemAdmin) {
      res.status(403).json({ error: 'Only the scenario owner or an admin can update it' });
      return;
    }

    const { name, description } = req.body;
    const data: Prisma.ScenarioUpdateInput = {};
    if (name !== undefined) data.name = String(name).trim();
    if (description !== undefined) data.description = description?.trim() || null;

    const updated = await prisma.scenario.update({
      where: { id },
      data,
    });

    res.json(updated);
  } catch (err) {
    console.error('Failed to update scenario:', err);
    res.status(500).json({ error: 'Failed to update scenario' });
  }
});

/**
 * POST /api/scenarios/:id/items/:itemId/toggle — Toggle include/exclude.
 */
router.post('/api/scenarios/:id/items/:itemId/toggle', requireAuth, async (req: Request, res: Response) => {
  try {
    const scenarioId = parseInt(req.params.id as string);
    const itemId = parseInt(req.params.itemId as string);
    if (isNaN(scenarioId) || isNaN(itemId)) {
      res.status(400).json({ error: 'Invalid scenario or item ID' });
      return;
    }

    const item = await prisma.scenarioItem.findFirst({
      where: { id: itemId, scenarioId },
    });

    if (!item) {
      res.status(404).json({ error: 'Scenario item not found' });
      return;
    }

    const newAction = item.action === 'INCLUDE' ? 'EXCLUDE' : 'INCLUDE';

    const updated = await prisma.scenarioItem.update({
      where: { id: itemId },
      data: {
        action: newAction,
        // Clear modified amount when toggling back to INCLUDE
        ...(newAction === 'INCLUDE' ? { modifiedAmount: null } : {}),
      },
    });

    res.json({
      id: updated.id,
      action: updated.action,
      modifiedAmount: decimalToNumber(updated.modifiedAmount),
      notes: updated.notes,
    });
  } catch (err) {
    console.error('Failed to toggle scenario item:', err);
    res.status(500).json({ error: 'Failed to toggle scenario item' });
  }
});

/**
 * PUT /api/scenarios/:id/items/:itemId — Modify a scenario item.
 */
router.put('/api/scenarios/:id/items/:itemId', requireAuth, async (req: Request, res: Response) => {
  try {
    const scenarioId = parseInt(req.params.id as string);
    const itemId = parseInt(req.params.itemId as string);
    if (isNaN(scenarioId) || isNaN(itemId)) {
      res.status(400).json({ error: 'Invalid scenario or item ID' });
      return;
    }

    const item = await prisma.scenarioItem.findFirst({
      where: { id: itemId, scenarioId },
    });

    if (!item) {
      res.status(404).json({ error: 'Scenario item not found' });
      return;
    }

    const { action, modifiedAmount, notes } = req.body;
    const data: Prisma.ScenarioItemUpdateInput = {};

    if (action !== undefined) {
      if (!['INCLUDE', 'EXCLUDE', 'MODIFY'].includes(action)) {
        res.status(400).json({ error: 'action must be INCLUDE, EXCLUDE, or MODIFY' });
        return;
      }
      data.action = action;
    }
    if (modifiedAmount !== undefined) {
      data.modifiedAmount = modifiedAmount === null ? null : new Prisma.Decimal(modifiedAmount);
    }
    if (notes !== undefined) {
      data.notes = notes?.trim() || null;
    }

    const updated = await prisma.scenarioItem.update({
      where: { id: itemId },
      data,
    });

    res.json({
      id: updated.id,
      action: updated.action,
      modifiedAmount: decimalToNumber(updated.modifiedAmount),
      notes: updated.notes,
    });
  } catch (err) {
    console.error('Failed to update scenario item:', err);
    res.status(500).json({ error: 'Failed to update scenario item' });
  }
});

/**
 * DELETE /api/scenarios/:id — Delete scenario and cascade items.
 */
router.delete('/api/scenarios/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid scenario ID' });
      return;
    }

    const scenario = await prisma.scenario.findUnique({ where: { id } });
    if (!scenario) {
      res.status(404).json({ error: 'Scenario not found' });
      return;
    }

    // Owner or system admin
    if (scenario.createdById !== req.helmUser!.id && !req.helmUser!.systemAdmin) {
      res.status(403).json({ error: 'Only the scenario owner or an admin can delete it' });
      return;
    }

    // Delete items first (no cascade due to onDelete: NoAction), then scenario
    await prisma.$transaction([
      prisma.scenarioItem.deleteMany({ where: { scenarioId: id } }),
      prisma.scenario.delete({ where: { id } }),
    ]);

    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete scenario:', err);
    res.status(500).json({ error: 'Failed to delete scenario' });
  }
});

export default router;
