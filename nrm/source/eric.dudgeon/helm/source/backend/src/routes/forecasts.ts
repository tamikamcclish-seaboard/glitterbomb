import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/roles';
import { segmentFilter } from '../middleware/visibility';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

/** Convert Prisma Decimal fields to numbers for JSON serialization. */
function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

/** Bell curve weights for monthly distribution (Jan–Dec). */
const BELL_WEIGHTS = [0.06, 0.07, 0.08, 0.09, 0.10, 0.11, 0.10, 0.09, 0.08, 0.08, 0.07, 0.07];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Serialize a forecast record, converting Decimal fields to numbers. */
function serializeForecast(forecast: any): any {
  const result = { ...forecast };
  if (result.entries) {
    result.entries = result.entries.map((e: any) => ({
      ...e,
      forecastAmount: decimalToNumber(e.forecastAmount),
      actualAmount: decimalToNumber(e.actualAmount),
    }));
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

// ─── Routes ───

/**
 * GET /api/forecasts/summary — Forecast summary aggregated from investments.
 * Must be mounted BEFORE /:id to avoid param collision.
 */
router.get('/api/forecasts/summary', requireAuth, async (req: Request, res: Response) => {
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

    const investments = await prisma.investment.findMany({
      where,
      select: {
        segmentId: true,
        requestedAmount: true,
        budgetedAmount: true,
        approvedAmount: true,
        spentAmount: true,
        forecastAmount: true,
      },
    });

    const allSegments = await prisma.segment.findMany({
      select: { id: true, name: true, code: true, parentId: true },
    });
    const topLevelMap = buildTopLevelMap(allSegments);

    // Totals + segment aggregation
    const segmentAgg = new Map<number, {
      segmentId: number; segmentName: string;
      budgeted: number; forecast: number; approved: number; actual: number; count: number;
    }>();

    const totals = { budgeted: 0, forecast: 0, approved: 0, actual: 0, count: 0 };

    for (const inv of investments) {
      const topLevel = topLevelMap.get(inv.segmentId) ?? { id: inv.segmentId, name: 'Unknown' };
      const budgeted = Number(inv.budgetedAmount ?? inv.requestedAmount ?? 0);
      const forecast = Number(inv.forecastAmount ?? budgeted);
      const approved = Number(inv.approvedAmount ?? 0);
      const actual = Number(inv.spentAmount ?? 0);

      if (!segmentAgg.has(topLevel.id)) {
        segmentAgg.set(topLevel.id, {
          segmentId: topLevel.id, segmentName: topLevel.name,
          budgeted: 0, forecast: 0, approved: 0, actual: 0, count: 0,
        });
      }
      const seg = segmentAgg.get(topLevel.id)!;
      seg.budgeted += budgeted;
      seg.forecast += forecast;
      seg.approved += approved;
      seg.actual += actual;
      seg.count += 1;

      totals.budgeted += budgeted;
      totals.forecast += forecast;
      totals.approved += approved;
      totals.actual += actual;
      totals.count += 1;
    }

    // Monthly distribution using bell curve weights
    const now = new Date();
    const currentMonth = now.getMonth(); // 0-based
    const isCurrentYear = now.getFullYear() === fiscalYear;
    const isPastYear = now.getFullYear() > fiscalYear;

    const monthly = BELL_WEIGHTS.map((weight, i) => {
      const monthForecast = totals.forecast * weight;
      const monthBudget = totals.budgeted * weight;

      // Distribute actuals for months that have passed
      let monthActual = 0;
      if (isPastYear || (isCurrentYear && i <= currentMonth)) {
        // Proportionally distribute total actual across elapsed months
        const elapsedMonths = isPastYear ? 12 : currentMonth + 1;
        const elapsedWeightSum = BELL_WEIGHTS.slice(0, elapsedMonths).reduce((a, b) => a + b, 0);
        monthActual = elapsedWeightSum > 0
          ? totals.actual * (weight / elapsedWeightSum)
          : 0;
      }

      return {
        month: i + 1,
        monthName: MONTH_NAMES[i],
        forecast: Math.round(monthForecast * 100) / 100,
        budget: Math.round(monthBudget * 100) / 100,
        actual: Math.round(monthActual * 100) / 100,
        cumForecast: 0,
        cumActual: 0,
      };
    });

    // Calculate cumulative values
    let cumForecast = 0;
    let cumActual = 0;
    for (const m of monthly) {
      cumForecast += m.forecast;
      cumActual += m.actual;
      m.cumForecast = Math.round(cumForecast * 100) / 100;
      m.cumActual = Math.round(cumActual * 100) / 100;
    }

    res.json({
      monthly,
      segments: Array.from(segmentAgg.values()),
      totals,
    });
  } catch (err) {
    console.error('Forecast summary error:', err);
    res.status(500).json({ error: 'Failed to load forecast summary' });
  }
});

/**
 * GET /api/forecasts — List forecasts with optional filters.
 */
router.get('/api/forecasts', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = req.query.fiscalYear ? parseInt(req.query.fiscalYear as string) : undefined;
    const segmentId = req.query.segmentId ? parseInt(req.query.segmentId as string) : undefined;
    const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;

    const where: Prisma.ForecastWhereInput = {
      ...segmentFilter(req),
      ...(fiscalYear ? { fiscalYear } : {}),
      ...(segmentId ? { segmentId } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    };

    const forecasts = await prisma.forecast.findMany({
      where,
      include: {
        segment: { select: { id: true, name: true, code: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { entries: true } },
      },
      orderBy: [{ fiscalYear: 'desc' }, { name: 'asc' }],
    });

    res.json(forecasts);
  } catch (err) {
    console.error('List forecasts error:', err);
    res.status(500).json({ error: 'Failed to load forecasts' });
  }
});

/**
 * GET /api/forecasts/:id — Get a single forecast with all entries.
 */
router.get('/api/forecasts/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid forecast ID' }); return; }

    const forecast = await prisma.forecast.findUnique({
      where: { id },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        entries: {
          include: {
            investment: { select: { id: true, arNumber: true, title: true } },
          },
          orderBy: [{ year: 'asc' }, { month: 'asc' }],
        },
      },
    });

    if (!forecast) { res.status(404).json({ error: 'Forecast not found' }); return; }

    res.json(serializeForecast(forecast));
  } catch (err) {
    console.error('Get forecast error:', err);
    res.status(500).json({ error: 'Failed to load forecast' });
  }
});

/**
 * POST /api/forecasts — Create a new forecast (ADMIN/FINANCE only).
 */
router.post('/api/forecasts', requireAuth, requireRole('ADMIN', 'FINANCE'), async (req: Request, res: Response) => {
  try {
    const { name, segmentId, fiscalYear, entries } = req.body;

    if (!name || !segmentId || !fiscalYear) {
      res.status(400).json({ error: 'name, segmentId, and fiscalYear are required' });
      return;
    }

    const forecast = await prisma.$transaction(async (tx) => {
      const created = await tx.forecast.create({
        data: {
          name: String(name),
          segmentId: Number(segmentId),
          fiscalYear: Number(fiscalYear),
          createdById: req.helmUser?.id ?? null,
        },
      });

      if (entries && Array.isArray(entries) && entries.length > 0) {
        await tx.forecastEntry.createMany({
          data: entries.map((e: any) => ({
            forecastId: created.id,
            investmentId: e.investmentId ? Number(e.investmentId) : null,
            month: Number(e.month),
            year: Number(e.year),
            forecastAmount: new Prisma.Decimal(e.forecastAmount),
            actualAmount: e.actualAmount != null ? new Prisma.Decimal(e.actualAmount) : null,
            notes: e.notes ? String(e.notes) : null,
          })),
        });
      }

      return tx.forecast.findUnique({
        where: { id: created.id },
        include: {
          segment: { select: { id: true, name: true, code: true } },
          entries: true,
        },
      });
    });

    res.status(201).json(serializeForecast(forecast));
  } catch (err) {
    console.error('Create forecast error:', err);
    res.status(500).json({ error: 'Failed to create forecast' });
  }
});

/**
 * PUT /api/forecasts/:id — Update a forecast (ADMIN/FINANCE only).
 */
router.put('/api/forecasts/:id', requireAuth, requireRole('ADMIN', 'FINANCE'), async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid forecast ID' }); return; }

    const existing = await prisma.forecast.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Forecast not found' }); return; }

    const { name, segmentId, fiscalYear, version, isActive, lockedThroughMonth } = req.body;

    const forecast = await prisma.forecast.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name) } : {}),
        ...(segmentId !== undefined ? { segmentId: Number(segmentId) } : {}),
        ...(fiscalYear !== undefined ? { fiscalYear: Number(fiscalYear) } : {}),
        ...(version !== undefined ? { version: Number(version) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(lockedThroughMonth !== undefined ? { lockedThroughMonth: Number(lockedThroughMonth) } : {}),
      },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { entries: true } },
      },
    });

    res.json(forecast);
  } catch (err) {
    console.error('Update forecast error:', err);
    res.status(500).json({ error: 'Failed to update forecast' });
  }
});

/**
 * PUT /api/forecasts/:id/entries — Bulk upsert forecast entries.
 */
router.put('/api/forecasts/:id/entries', requireAuth, requireRole('ADMIN', 'FINANCE'), async (req: Request, res: Response) => {
  try {
    const forecastId = parseInt(req.params.id as string);
    if (isNaN(forecastId)) { res.status(400).json({ error: 'Invalid forecast ID' }); return; }

    const existing = await prisma.forecast.findUnique({ where: { id: forecastId } });
    if (!existing) { res.status(404).json({ error: 'Forecast not found' }); return; }

    const { entries } = req.body;
    if (!entries || !Array.isArray(entries)) {
      res.status(400).json({ error: 'entries array is required' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const entry of entries) {
        const data = {
          forecastId,
          investmentId: entry.investmentId ? Number(entry.investmentId) : null,
          month: Number(entry.month),
          year: Number(entry.year),
          forecastAmount: new Prisma.Decimal(entry.forecastAmount),
          actualAmount: entry.actualAmount != null ? new Prisma.Decimal(entry.actualAmount) : null,
          notes: entry.notes ? String(entry.notes) : null,
        };

        if (entry.id) {
          await tx.forecastEntry.update({
            where: { id: Number(entry.id) },
            data,
          });
        } else {
          await tx.forecastEntry.create({ data });
        }
      }
    });

    const forecast = await prisma.forecast.findUnique({
      where: { id: forecastId },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        entries: {
          orderBy: [{ year: 'asc' }, { month: 'asc' }],
        },
      },
    });

    res.json(serializeForecast(forecast));
  } catch (err) {
    console.error('Update forecast entries error:', err);
    res.status(500).json({ error: 'Failed to update forecast entries' });
  }
});

export default router;
