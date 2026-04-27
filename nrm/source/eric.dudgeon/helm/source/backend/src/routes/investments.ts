import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { segmentFilter } from '../middleware/visibility';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

/**
 * Generate the next AR number for a given fiscal year.
 * Format: AR-YYYY-NNNN (zero-padded sequential).
 */
async function generateArNumber(fiscalYear: number): Promise<string> {
  const prefix = `AR-${fiscalYear}-`;
  const latest = await prisma.investment.findFirst({
    where: { arNumber: { startsWith: prefix } },
    orderBy: { arNumber: 'desc' },
    select: { arNumber: true },
  });
  const nextSeq = latest
    ? parseInt(latest.arNumber.split('-')[2]) + 1
    : 1;
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

/** Convert Prisma Decimal fields to numbers for JSON serialization. */
function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

/** Map an investment record, converting all Decimal fields to numbers. */
function serializeInvestment(inv: any): any {
  const decimalFields = [
    'requestedAmount', 'budgetedAmount', 'approvedAmount', 'spentAmount', 'forecastAmount',
    'estimatedRoi', 'npv', 'irr',
  ];
  const result = { ...inv };
  for (const field of decimalFields) {
    if (field in result) {
      result[field] = decimalToNumber(result[field]);
    }
  }
  // Serialize nested costLines if present
  if (result.costLines) {
    result.costLines = result.costLines.map((cl: any) => ({
      ...cl,
      amount: decimalToNumber(cl.amount),
    }));
  }
  return result;
}

// Valid enum values for input validation
const VALID_CATEGORIES = [
  'COMPLIANCE', 'EQUITY_CONTRIBUTION', 'EXPANSION', 'IT',
  'PROFIT_IMPROVEMENT', 'REPLACEMENT', 'UNBUDGETED_IDEA',
] as const;

const VALID_STATUSES = [
  'UNSUBMITTED', 'PENDING', 'APPROVED', 'DENIED',
  'REMANDED', 'CLOSED', 'INVALIDATED',
] as const;

const VALID_SORT_FIELDS = [
  'createdAt', 'updatedAt', 'title', 'arNumber', 'requestedAmount',
  'approvedAmount', 'status', 'category', 'fiscalYear',
] as const;

// ─── Routes ───

/**
 * GET /api/investments/stats — Summary statistics for the dashboard.
 * Must be mounted BEFORE /:id to avoid param collision.
 */
router.get('/api/investments/stats', requireAuth, async (req: Request, res: Response) => {
  try {
    const fiscalYear = req.query.fiscalYear ? parseInt(req.query.fiscalYear as string) : undefined;
    const where: Prisma.InvestmentWhereInput = {
      ...segmentFilter(req),
      ...(fiscalYear ? { fiscalYear } : {}),
    };

    const [total, byStatus, aggregates] = await Promise.all([
      prisma.investment.count({ where }),
      prisma.investment.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
      prisma.investment.aggregate({
        where,
        _sum: {
          requestedAmount: true,
          approvedAmount: true,
          spentAmount: true,
        },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of byStatus) {
      statusCounts[row.status] = row._count;
    }

    res.json({
      total,
      byStatus: statusCounts,
      totalRequestedAmount: decimalToNumber(aggregates._sum.requestedAmount),
      totalApprovedAmount: decimalToNumber(aggregates._sum.approvedAmount),
      totalSpentAmount: decimalToNumber(aggregates._sum.spentAmount),
    });
  } catch (err) {
    console.error('Failed to fetch investment stats:', err);
    res.status(500).json({ error: 'Failed to fetch investment statistics' });
  }
});

/**
 * GET /api/investments — List investments with pagination, filtering, sorting.
 */
router.get('/api/investments', requireAuth, async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));

    // Build filter
    const where: Prisma.InvestmentWhereInput = {
      ...segmentFilter(req),
    };

    if (req.query.status) {
      const status = (req.query.status as string).toUpperCase();
      if (VALID_STATUSES.includes(status as any)) {
        where.status = status;
      }
    }
    if (req.query.category) {
      const category = (req.query.category as string).toUpperCase();
      if (VALID_CATEGORIES.includes(category as any)) {
        where.category = category;
      }
    }
    if (req.query.segmentId) {
      const segmentId = parseInt(req.query.segmentId as string);
      if (!isNaN(segmentId)) {
        // Only allow if within visible segments
        if (!req.visibleSegmentIds || req.visibleSegmentIds.includes(segmentId)) {
          where.segmentId = segmentId;
        }
      }
    }
    if (req.query.fiscalYear) {
      const fiscalYear = parseInt(req.query.fiscalYear as string);
      if (!isNaN(fiscalYear)) {
        where.fiscalYear = fiscalYear;
      }
    }
    if (req.query.search) {
      const search = (req.query.search as string).trim();
      if (search.length > 0) {
        where.OR = [
          { title: { contains: search } },
          { arNumber: { contains: search } },
        ];
      }
    }

    // Sorting
    const sortBy = VALID_SORT_FIELDS.includes(req.query.sortBy as any)
      ? (req.query.sortBy as string)
      : 'createdAt';
    const sortDir = (req.query.sortDir as string)?.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [data, total] = await Promise.all([
      prisma.investment.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortDir },
        include: {
          segment: { select: { id: true, name: true, code: true } },
          requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
          approvalRoute: { select: { id: true, name: true } },
        },
      }),
      prisma.investment.count({ where }),
    ]);

    res.json({
      data: data.map(serializeInvestment),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error('Failed to fetch investments:', err);
    res.status(500).json({ error: 'Failed to fetch investments' });
  }
});

/**
 * GET /api/investments/:id — Get a single investment with full relations.
 */
router.get('/api/investments/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const investment = await prisma.investment.findUnique({
      where: { id },
      include: {
        segment: true,
        department: true,
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
        sponsor: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        lastModifiedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        account: true,
        investmentSize: true,
        rationale: true,
        approvalRoute: {
          include: {
            steps: { orderBy: { stepOrder: 'asc' } },
          },
        },
        approvalActions: {
          include: {
            actor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        comments: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        costLines: {
          include: { costCategory: true },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          include: {
            attachmentType: true,
            uploadedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        checklistItems: { orderBy: { sortOrder: 'asc' } },
        customFieldValues: {
          include: { field: true },
        },
      },
    });

    if (!investment) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    // Check org visibility
    if (req.visibleSegmentIds && !req.visibleSegmentIds.includes(investment.segmentId)) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    res.json(serializeInvestment(investment));
  } catch (err) {
    console.error('Failed to fetch investment:', err);
    res.status(500).json({ error: 'Failed to fetch investment' });
  }
});

/**
 * POST /api/investments — Create a new investment.
 */
router.post('/api/investments', requireAuth, async (req: Request, res: Response) => {
  try {
    const { title, segmentId, category, requestedAmount, fiscalYear, ...rest } = req.body;

    // Validate required fields
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      res.status(400).json({ error: 'title is required' });
      return;
    }
    if (!segmentId || typeof segmentId !== 'number') {
      res.status(400).json({ error: 'segmentId is required and must be a number' });
      return;
    }
    if (!category || !VALID_CATEGORIES.includes(category.toUpperCase())) {
      res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
      return;
    }
    if (requestedAmount == null || typeof requestedAmount !== 'number') {
      res.status(400).json({ error: 'requestedAmount is required and must be a number' });
      return;
    }
    if (!fiscalYear || typeof fiscalYear !== 'number') {
      res.status(400).json({ error: 'fiscalYear is required and must be a number' });
      return;
    }

    // Check segment visibility
    if (req.visibleSegmentIds && !req.visibleSegmentIds.includes(segmentId)) {
      res.status(403).json({ error: 'You do not have access to the specified segment' });
      return;
    }

    const arNumber = await generateArNumber(fiscalYear);
    const userId = req.helmUser!.id;

    // Allowlist of optional fields to prevent mass assignment
    const allowedOptionalFields = [
      'description', 'departmentId', 'sponsorId', 'priority',
      'budgetedAmount', 'estimatedRoi', 'npv', 'irr', 'paybackPeriodMonths',
      'requestedStartDate', 'requestedEndDate',
      'budgetId', 'accountId', 'investmentSizeId', 'rationaleId', 'approvalRouteId',
      'plannedDurationMonths', 'departmentalReview', 'corporateReview',
      'dailysDepartment', 'tccbDepartment', 'foodsEnergyLocation',
      'vendor', 'budgetStatus', 'paymentStatus',
    ];
    const optionalData: Record<string, any> = {};
    for (const field of allowedOptionalFields) {
      if (rest[field] !== undefined) {
        optionalData[field] = rest[field];
      }
    }

    const investment = await prisma.investment.create({
      data: {
        title: title.trim(),
        arNumber,
        segmentId,
        category: category.toUpperCase(),
        requestedAmount,
        fiscalYear,
        status: 'UNSUBMITTED',
        requestorId: userId,
        createdById: userId,
        lastModifiedById: userId,
        ...optionalData,
      },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    res.status(201).json(serializeInvestment(investment));
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'An investment with this identifier already exists' });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({ error: 'Invalid foreign key reference — check segmentId and other IDs' });
      return;
    }
    console.error('Failed to create investment:', err);
    res.status(500).json({ error: 'Failed to create investment' });
  }
});

/**
 * PUT /api/investments/:id — Update an existing investment.
 * Only allowed when status is UNSUBMITTED or REMANDED.
 */
router.put('/api/investments/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const existing = await prisma.investment.findUnique({
      where: { id },
      select: { id: true, status: true, requestorId: true, segmentId: true },
    });

    if (!existing) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    // Check org visibility
    if (req.visibleSegmentIds && !req.visibleSegmentIds.includes(existing.segmentId)) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    // Only requestor or admin can edit
    const user = req.helmUser!;
    const isAdmin = user.role === 'ADMIN' || user.systemAdmin;
    if (existing.requestorId !== user.id && !isAdmin) {
      res.status(403).json({ error: 'Only the requestor or an admin can edit this investment' });
      return;
    }

    // Only editable in UNSUBMITTED or REMANDED status
    if (!['UNSUBMITTED', 'REMANDED'].includes(existing.status)) {
      res.status(409).json({
        error: `Cannot edit investment in ${existing.status} status. Only UNSUBMITTED or REMANDED investments can be edited.`,
      });
      return;
    }

    // Prevent changing arNumber or investmentCode
    const { arNumber: _ar, investmentCode: _ic, id: _id, status: _s, ...updateData } = req.body;

    // Allowlist of updatable fields
    const allowedFields = [
      'title', 'description', 'segmentId', 'departmentId', 'sponsorId',
      'category', 'priority', 'requestedAmount', 'budgetedAmount',
      'estimatedRoi', 'npv', 'irr', 'paybackPeriodMonths',
      'requestedStartDate', 'requestedEndDate',
      'budgetId', 'accountId', 'investmentSizeId', 'rationaleId', 'approvalRouteId',
      'plannedDurationMonths', 'fiscalYear',
      'departmentalReview', 'corporateReview',
      'dailysDepartment', 'tccbDepartment', 'foodsEnergyLocation',
      'vendor', 'budgetStatus', 'paymentStatus',
    ];
    const sanitized: Record<string, any> = {};
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        sanitized[field] = updateData[field];
      }
    }

    // Validate category if provided
    if (sanitized.category && !VALID_CATEGORIES.includes(sanitized.category.toUpperCase())) {
      res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
      return;
    }
    if (sanitized.category) {
      sanitized.category = sanitized.category.toUpperCase();
    }

    // Check segment visibility if changing segment
    if (sanitized.segmentId && req.visibleSegmentIds && !req.visibleSegmentIds.includes(sanitized.segmentId)) {
      res.status(403).json({ error: 'You do not have access to the specified segment' });
      return;
    }

    const investment = await prisma.investment.update({
      where: { id },
      data: {
        ...sanitized,
        lastModifiedById: user.id,
      },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    res.json(serializeInvestment(investment));
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'An investment with this identifier already exists' });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({ error: 'Invalid foreign key reference — check segmentId and other IDs' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }
    console.error('Failed to update investment:', err);
    res.status(500).json({ error: 'Failed to update investment' });
  }
});

/**
 * DELETE /api/investments/:id — Not implemented (returns 405).
 */
router.delete('/api/investments/:id', requireAuth, (_req: Request, res: Response) => {
  res.status(405).json({ error: 'Deleting investments is not supported. Use status changes instead.' });
});

export default router;
