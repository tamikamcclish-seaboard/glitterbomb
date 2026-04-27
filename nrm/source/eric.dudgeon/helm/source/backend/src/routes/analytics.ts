import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

function toNumber(value: Prisma.Decimal | null | undefined): number {
  if (value == null) return 0;
  return Number(value);
}

function getFiscalYear(req: Request): number {
  const fy = parseInt(req.query.fiscalYear as string, 10);
  return isNaN(fy) ? new Date().getFullYear() : fy;
}

const STATUS_COLORS: Record<string, string> = {
  UNSUBMITTED: '#9CA3AF',
  PENDING: '#F59E0B',
  APPROVED: '#10B981',
  DENIED: '#EF4444',
  REMANDED: '#F97316',
  CLOSED: '#047857',
  INVALIDATED: '#374151',
};

const STATUS_LABELS: Record<string, string> = {
  UNSUBMITTED: 'Unsubmitted',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  DENIED: 'Denied',
  REMANDED: 'Remanded',
  CLOSED: 'Closed',
  INVALIDATED: 'Invalidated',
};

// ─── 1. KPI Summary ───

router.get('/api/analytics/kpis', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = getFiscalYear(req);

    const [approvedAgg, activeCount, pendingAgg, budgetAgg] = await Promise.all([
      // Total approved capex (APPROVED + CLOSED)
      prisma.investment.aggregate({
        where: { fiscalYear, status: { in: ['APPROVED', 'CLOSED'] } },
        _sum: { approvedAmount: true },
      }),
      // Active AR count (UNSUBMITTED + PENDING)
      prisma.investment.count({
        where: { fiscalYear, status: { in: ['UNSUBMITTED', 'PENDING'] } },
      }),
      // Pending amount & count
      prisma.investment.aggregate({
        where: { fiscalYear, status: 'PENDING' },
        _sum: { requestedAmount: true },
        _count: { id: true },
      }),
      // Budget utilization
      prisma.budget.aggregate({
        where: { fiscalYear },
        _sum: { totalAmount: true, spentAmount: true },
      }),
    ]);

    const totalBudgeted = toNumber(budgetAgg._sum.totalAmount);
    const totalSpent = toNumber(budgetAgg._sum.spentAmount);
    const budgetUtilization = totalBudgeted > 0
      ? Math.round((totalSpent / totalBudgeted) * 1000) / 10
      : 0;

    res.json({
      totalCapex: toNumber(approvedAgg._sum.approvedAmount),
      activeArs: activeCount,
      pendingAmount: toNumber(pendingAgg._sum.requestedAmount),
      pendingCount: pendingAgg._count.id,
      budgetUtilization,
      totalBudgeted,
      totalSpent,
    });
  } catch (err) {
    console.error('KPI error:', err);
    res.status(500).json({ error: 'Failed to load KPIs' });
  }
});

// ─── 2. CapEx by Segment ───

router.get('/api/analytics/capex-by-segment', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = getFiscalYear(req);

    const grouped = await prisma.investment.groupBy({
      by: ['segmentId'],
      where: { fiscalYear, status: { in: ['APPROVED', 'CLOSED'] } },
      _sum: { approvedAmount: true },
    });

    const segmentIds = grouped.map((g) => g.segmentId);
    const segments = await prisma.segment.findMany({
      where: { id: { in: segmentIds } },
      select: { id: true, name: true, code: true, color: true },
    });

    const segmentMap = new Map(segments.map((s) => [s.id, s]));
    const DEFAULT_COLORS = ['#1976D2', '#388E3C', '#F57C00', '#7B1FA2', '#C62828', '#00838F', '#4E342E'];

    const result = grouped.map((g, i) => {
      const seg = segmentMap.get(g.segmentId);
      return {
        segment: seg?.name ?? 'Unknown',
        segmentCode: seg?.code ?? '',
        color: seg?.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
        total: toNumber(g._sum.approvedAmount),
      };
    }).sort((a, b) => b.total - a.total);

    res.json(result);
  } catch (err) {
    console.error('CapEx by segment error:', err);
    res.status(500).json({ error: 'Failed to load capex by segment' });
  }
});

// ─── 3. Pipeline Status ───

router.get('/api/analytics/pipeline-status', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = getFiscalYear(req);

    const grouped = await prisma.investment.groupBy({
      by: ['status'],
      where: { fiscalYear },
      _count: { id: true },
    });

    const result = grouped.map((g) => ({
      status: g.status,
      label: STATUS_LABELS[g.status] ?? g.status,
      count: g._count.id,
      color: STATUS_COLORS[g.status] ?? '#9CA3AF',
    }));

    // Sort by a fixed order
    const ORDER = ['UNSUBMITTED', 'PENDING', 'APPROVED', 'DENIED', 'REMANDED', 'CLOSED', 'INVALIDATED'];
    result.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

    res.json(result);
  } catch (err) {
    console.error('Pipeline status error:', err);
    res.status(500).json({ error: 'Failed to load pipeline status' });
  }
});

// ─── 4. Budget Utilization by Segment ───

router.get('/api/analytics/budget-utilization', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = getFiscalYear(req);

    // Get top-level segments (parentId is null)
    const topSegments = await prisma.segment.findMany({
      where: { parentId: null, isActive: true },
      select: { id: true, name: true, code: true, color: true },
    });

    // Get all segments for hierarchy mapping
    const allSegments = await prisma.segment.findMany({
      where: { isActive: true },
      select: { id: true, parentId: true },
    });

    // Build map: segmentId → top-level segment id
    const parentMap = new Map<number, number>();
    for (const seg of allSegments) {
      if (seg.parentId === null) {
        parentMap.set(seg.id, seg.id);
      }
    }
    // Resolve children to their top-level parent
    let changed = true;
    while (changed) {
      changed = false;
      for (const seg of allSegments) {
        if (!parentMap.has(seg.id) && seg.parentId !== null && parentMap.has(seg.parentId)) {
          parentMap.set(seg.id, parentMap.get(seg.parentId)!);
          changed = true;
        }
      }
    }

    // Get budgets and investments for the fiscal year
    const [budgets, investments] = await Promise.all([
      prisma.budget.findMany({
        where: { fiscalYear },
        select: { segmentId: true, totalAmount: true, spentAmount: true },
      }),
      prisma.investment.findMany({
        where: { fiscalYear, status: { in: ['APPROVED', 'CLOSED'] } },
        select: { segmentId: true, approvedAmount: true },
      }),
    ]);

    // Also count all investments per top-level segment
    const allInvestments = await prisma.investment.groupBy({
      by: ['segmentId'],
      where: { fiscalYear },
      _count: { id: true },
    });

    // Roll up to top-level segments
    const topMap = new Map<number, { budgeted: number; spent: number; approved: number; count: number }>();
    for (const ts of topSegments) {
      topMap.set(ts.id, { budgeted: 0, spent: 0, approved: 0, count: 0 });
    }

    for (const b of budgets) {
      const topId = parentMap.get(b.segmentId);
      if (topId !== undefined && topMap.has(topId)) {
        const entry = topMap.get(topId)!;
        entry.budgeted += toNumber(b.totalAmount);
        entry.spent += toNumber(b.spentAmount);
      }
    }

    for (const inv of investments) {
      const topId = parentMap.get(inv.segmentId);
      if (topId !== undefined && topMap.has(topId)) {
        topMap.get(topId)!.approved += toNumber(inv.approvedAmount);
      }
    }

    for (const gi of allInvestments) {
      const topId = parentMap.get(gi.segmentId);
      if (topId !== undefined && topMap.has(topId)) {
        topMap.get(topId)!.count += gi._count.id;
      }
    }

    const DEFAULT_COLORS = ['#1976D2', '#388E3C', '#F57C00', '#7B1FA2', '#C62828', '#00838F'];
    const result = topSegments.map((ts, i) => {
      const data = topMap.get(ts.id)!;
      return {
        segment: ts.name,
        color: ts.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
        budgeted: data.budgeted,
        spent: data.spent,
        approved: data.approved,
        utilization: data.budgeted > 0
          ? Math.round((data.spent / data.budgeted) * 1000) / 10
          : 0,
        count: data.count,
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Budget utilization error:', err);
    res.status(500).json({ error: 'Failed to load budget utilization' });
  }
});

// ─── 5. Recent Approvals ───

router.get('/api/analytics/recent-approvals', requireAuth, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string, 10) || 10, 50);

    const actions = await prisma.approvalAction.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        comment: true,
        stepOrder: true,
        createdAt: true,
        investment: {
          select: {
            id: true,
            arNumber: true,
            title: true,
          },
        },
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const result = actions.map((a) => ({
      id: a.id,
      investmentId: a.investment.id,
      arNumber: a.investment.arNumber,
      title: a.investment.title,
      action: a.action,
      actorName: `${a.actor.firstName} ${a.actor.lastName}`,
      stepOrder: a.stepOrder,
      date: a.createdAt,
    }));

    res.json(result);
  } catch (err) {
    console.error('Recent approvals error:', err);
    res.status(500).json({ error: 'Failed to load recent approvals' });
  }
});

export default router;
