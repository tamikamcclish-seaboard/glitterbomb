import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { segmentFilter } from '../middleware/visibility';

const prisma = new PrismaClient();
const router = Router();

// ─── Column Metadata ───

interface ColumnDef {
  key: string;
  label: string;
  type: 'string' | 'number' | 'date';
}

const REPORT_COLUMNS: ColumnDef[] = [
  { key: 'ar_number', label: 'AR Number', type: 'string' },
  { key: 'investment_code', label: 'Investment Code', type: 'string' },
  { key: 'title', label: 'Title', type: 'string' },
  { key: 'description', label: 'Description', type: 'string' },
  { key: 'segment', label: 'Segment', type: 'string' },
  { key: 'category', label: 'Category', type: 'string' },
  { key: 'status', label: 'Status', type: 'string' },
  { key: 'priority', label: 'Priority', type: 'string' },
  { key: 'fiscal_year', label: 'Fiscal Year', type: 'number' },
  { key: 'requested_amount', label: 'Requested Amount', type: 'number' },
  { key: 'budgeted_amount', label: 'Budgeted Amount', type: 'number' },
  { key: 'approved_amount', label: 'Approved Amount', type: 'number' },
  { key: 'spent_amount', label: 'Spent Amount', type: 'number' },
  { key: 'forecast_amount', label: 'Forecast Amount', type: 'number' },
  { key: 'estimated_roi', label: 'Estimated ROI', type: 'number' },
  { key: 'npv', label: 'NPV', type: 'number' },
  { key: 'irr', label: 'IRR', type: 'number' },
  { key: 'payback_period_months', label: 'Payback Period (Months)', type: 'number' },
  { key: 'requested_start_date', label: 'Requested Start Date', type: 'date' },
  { key: 'requested_end_date', label: 'Requested End Date', type: 'date' },
  { key: 'in_service_date', label: 'In-Service Date', type: 'date' },
  { key: 'planned_duration_months', label: 'Planned Duration (Months)', type: 'number' },
  { key: 'actual_duration_months', label: 'Actual Duration (Months)', type: 'number' },
  { key: 'departmental_review', label: 'Departmental Review', type: 'string' },
  { key: 'corporate_review', label: 'Corporate Review', type: 'string' },
  { key: 'requestor', label: 'Requestor', type: 'string' },
  { key: 'created_at', label: 'Created At', type: 'date' },
  { key: 'submitted_at', label: 'Submitted At', type: 'date' },
  { key: 'approved_at', label: 'Approved At', type: 'date' },
];

const VALID_COLUMN_KEYS = new Set(REPORT_COLUMNS.map(c => c.key));

// Map report column keys → Prisma field names
const COLUMN_TO_PRISMA: Record<string, string> = {
  ar_number: 'arNumber',
  investment_code: 'investmentCode',
  title: 'title',
  description: 'description',
  category: 'category',
  status: 'status',
  priority: 'priority',
  fiscal_year: 'fiscalYear',
  requested_amount: 'requestedAmount',
  budgeted_amount: 'budgetedAmount',
  approved_amount: 'approvedAmount',
  spent_amount: 'spentAmount',
  forecast_amount: 'forecastAmount',
  estimated_roi: 'estimatedRoi',
  npv: 'npv',
  irr: 'irr',
  payback_period_months: 'paybackPeriodMonths',
  requested_start_date: 'requestedStartDate',
  requested_end_date: 'requestedEndDate',
  in_service_date: 'inServiceDate',
  planned_duration_months: 'plannedDurationMonths',
  actual_duration_months: 'actualDurationMonths',
  departmental_review: 'departmentalReview',
  corporate_review: 'corporateReview',
  created_at: 'createdAt',
  submitted_at: 'submittedAt',
  approved_at: 'approvedAt',
};

// Columns that require a join rather than a direct select
const JOIN_COLUMNS: Record<string, string> = {
  segment: 'segment',
  requestor: 'requestor',
};

const DECIMAL_FIELDS = new Set([
  'requestedAmount', 'budgetedAmount', 'approvedAmount', 'spentAmount',
  'forecastAmount', 'estimatedRoi', 'npv', 'irr',
]);

// ─── Helpers ───

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

interface ReportFilters {
  status?: string;
  category?: string;
  segmentId?: number;
  fiscalYear?: number;
}

function buildWhereClause(filters: ReportFilters, req: Request): Prisma.InvestmentWhereInput {
  const where: Prisma.InvestmentWhereInput = { ...segmentFilter(req) };
  if (filters.status) where.status = filters.status;
  if (filters.category) where.category = filters.category;
  if (filters.segmentId) where.segmentId = filters.segmentId;
  if (filters.fiscalYear) where.fiscalYear = filters.fiscalYear;
  return where;
}

function buildSelectAndInclude(columns: string[]): { select: Record<string, boolean>; include: Record<string, any> } {
  const select: Record<string, boolean> = { id: true };
  const include: Record<string, any> = {};

  for (const col of columns) {
    if (col in JOIN_COLUMNS) {
      if (col === 'segment') {
        include.segment = { select: { name: true } };
      } else if (col === 'requestor') {
        include.requestor = { select: { firstName: true, lastName: true } };
      }
    } else if (col in COLUMN_TO_PRISMA) {
      select[COLUMN_TO_PRISMA[col]] = true;
    }
  }

  // When using include, we need select on the main model too
  // But Prisma doesn't allow both select and include at top level.
  // So we use select and embed relations inside it.
  if (Object.keys(include).length > 0) {
    const merged: Record<string, any> = { ...select };
    for (const [key, val] of Object.entries(include)) {
      merged[key] = val;
    }
    return { select: merged, include: {} };
  }

  return { select, include: {} };
}

function projectRow(inv: any, columns: string[]): Record<string, any> {
  const row: Record<string, any> = {};
  for (const col of columns) {
    if (col === 'segment') {
      row[col] = inv.segment?.name ?? null;
    } else if (col === 'requestor') {
      row[col] = inv.requestor
        ? `${inv.requestor.firstName} ${inv.requestor.lastName}`
        : null;
    } else if (col in COLUMN_TO_PRISMA) {
      const prismaField = COLUMN_TO_PRISMA[col];
      const value = inv[prismaField];
      row[col] = DECIMAL_FIELDS.has(prismaField) ? decimalToNumber(value) : value;
    }
  }
  return row;
}

function getColumnLabel(key: string): string {
  return REPORT_COLUMNS.find(c => c.key === key)?.label ?? key;
}

// ─── Routes ───

/**
 * GET /api/reports/columns — Available report column definitions.
 */
router.get('/api/reports/columns', requireAuth, (_req: Request, res: Response) => {
  res.json(REPORT_COLUMNS);
});

/**
 * GET /api/reports — List saved reports visible to the current user.
 */
router.get('/api/reports', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const reports = await prisma.savedReport.findMany({
      where: {
        OR: [
          { createdById: userId },
          { isShared: true },
          { isSystem: true },
        ],
      },
      include: {
        createdBy: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = reports.map(r => ({
      ...r,
      createdByName: `${r.createdBy.firstName} ${r.createdBy.lastName}`,
      columns: r.columnsJson ? JSON.parse(r.columnsJson) : [],
      filters: r.filtersJson ? JSON.parse(r.filtersJson) : {},
    }));

    res.json(result);
  } catch (err) {
    console.error('Failed to list reports:', err);
    res.status(500).json({ error: 'Failed to load reports' });
  }
});

/**
 * GET /api/reports/:id — Get a single saved report config.
 */
router.get('/api/reports/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid report ID' }); return; }

    const report = await prisma.savedReport.findUnique({
      where: { id },
      include: { createdBy: { select: { firstName: true, lastName: true } } },
    });

    if (!report) { res.status(404).json({ error: 'Report not found' }); return; }

    // Visibility check: must be owner, shared, or system
    const userId = req.helmUser!.id;
    if (report.createdById !== userId && !report.isShared && !report.isSystem) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json({
      ...report,
      createdByName: `${report.createdBy.firstName} ${report.createdBy.lastName}`,
      columns: report.columnsJson ? JSON.parse(report.columnsJson) : [],
      filters: report.filtersJson ? JSON.parse(report.filtersJson) : {},
    });
  } catch (err) {
    console.error('Failed to get report:', err);
    res.status(500).json({ error: 'Failed to load report' });
  }
});

/**
 * POST /api/reports — Create a saved report.
 */
router.post('/api/reports', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const { name, description, entityType, columns, filters, sortBy, sortDir, isShared } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    if (!columns || !Array.isArray(columns) || columns.length === 0) {
      res.status(400).json({ error: 'At least one column is required' });
      return;
    }

    // Validate column keys
    const invalidCols = columns.filter((c: string) => !VALID_COLUMN_KEYS.has(c));
    if (invalidCols.length > 0) {
      res.status(400).json({ error: `Invalid columns: ${invalidCols.join(', ')}` });
      return;
    }

    // Validate sortBy if provided
    if (sortBy && !VALID_COLUMN_KEYS.has(sortBy)) {
      res.status(400).json({ error: `Invalid sortBy column: ${sortBy}` });
      return;
    }

    if (sortDir && sortDir !== 'asc' && sortDir !== 'desc') {
      res.status(400).json({ error: 'sortDir must be "asc" or "desc"' });
      return;
    }

    const report = await prisma.savedReport.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        entityType: entityType || 'investments',
        columnsJson: JSON.stringify(columns),
        filtersJson: filters ? JSON.stringify(filters) : null,
        sortBy: sortBy || null,
        sortDir: sortDir || 'desc',
        isShared: isShared === true,
        createdById: userId,
      },
    });

    res.status(201).json({
      ...report,
      columns,
      filters: filters || {},
    });
  } catch (err) {
    console.error('Failed to create report:', err);
    res.status(500).json({ error: 'Failed to create report' });
  }
});

/**
 * PUT /api/reports/:id — Update a saved report (owner or admin only).
 */
router.put('/api/reports/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid report ID' }); return; }

    const existing = await prisma.savedReport.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Report not found' }); return; }

    const userId = req.helmUser!.id;
    const isAdmin = req.helmUser!.role === 'ADMIN' || req.helmUser!.systemAdmin;
    if (existing.createdById !== userId && !isAdmin) {
      res.status(403).json({ error: 'Only the owner or an admin can update this report' });
      return;
    }

    const { name, description, columns, filters, sortBy, sortDir, isShared } = req.body;

    if (columns) {
      if (!Array.isArray(columns) || columns.length === 0) {
        res.status(400).json({ error: 'At least one column is required' });
        return;
      }
      const invalidCols = columns.filter((c: string) => !VALID_COLUMN_KEYS.has(c));
      if (invalidCols.length > 0) {
        res.status(400).json({ error: `Invalid columns: ${invalidCols.join(', ')}` });
        return;
      }
    }

    if (sortBy && !VALID_COLUMN_KEYS.has(sortBy)) {
      res.status(400).json({ error: `Invalid sortBy column: ${sortBy}` });
      return;
    }

    if (sortDir && sortDir !== 'asc' && sortDir !== 'desc') {
      res.status(400).json({ error: 'sortDir must be "asc" or "desc"' });
      return;
    }

    const data: Prisma.SavedReportUpdateInput = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description?.trim() || null;
    if (columns !== undefined) data.columnsJson = JSON.stringify(columns);
    if (filters !== undefined) data.filtersJson = JSON.stringify(filters);
    if (sortBy !== undefined) data.sortBy = sortBy || null;
    if (sortDir !== undefined) data.sortDir = sortDir;
    if (isShared !== undefined) data.isShared = isShared === true;

    const updated = await prisma.savedReport.update({ where: { id }, data });

    res.json({
      ...updated,
      columns: updated.columnsJson ? JSON.parse(updated.columnsJson) : [],
      filters: updated.filtersJson ? JSON.parse(updated.filtersJson) : {},
    });
  } catch (err) {
    console.error('Failed to update report:', err);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

/**
 * DELETE /api/reports/:id — Delete a saved report (owner or admin; not system reports).
 */
router.delete('/api/reports/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid report ID' }); return; }

    const existing = await prisma.savedReport.findUnique({ where: { id } });
    if (!existing) { res.status(404).json({ error: 'Report not found' }); return; }

    if (existing.isSystem) {
      res.status(403).json({ error: 'System reports cannot be deleted' });
      return;
    }

    const userId = req.helmUser!.id;
    const isAdmin = req.helmUser!.role === 'ADMIN' || req.helmUser!.systemAdmin;
    if (existing.createdById !== userId && !isAdmin) {
      res.status(403).json({ error: 'Only the owner or an admin can delete this report' });
      return;
    }

    await prisma.savedReport.delete({ where: { id } });
    res.json({ message: 'Report deleted' });
  } catch (err) {
    console.error('Failed to delete report:', err);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

/**
 * GET /api/reports/:id/run — Execute a saved report and return paginated results.
 */
router.get('/api/reports/:id/run', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid report ID' }); return; }

    const report = await prisma.savedReport.findUnique({ where: { id } });
    if (!report) { res.status(404).json({ error: 'Report not found' }); return; }

    const columns: string[] = report.columnsJson ? JSON.parse(report.columnsJson) : [];
    const filters: ReportFilters = report.filtersJson ? JSON.parse(report.filtersJson) : {};

    if (columns.length === 0) {
      res.status(400).json({ error: 'Report has no columns configured' });
      return;
    }

    const where = buildWhereClause(filters, req);
    const { select } = buildSelectAndInclude(columns);

    // Pagination
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(200, Math.max(1, parseInt(req.query.pageSize as string) || 50));
    const skip = (page - 1) * pageSize;

    // Sorting
    let orderBy: Prisma.InvestmentOrderByWithRelationInput = { createdAt: 'desc' };
    if (report.sortBy && report.sortBy in COLUMN_TO_PRISMA) {
      const prismaField = COLUMN_TO_PRISMA[report.sortBy];
      orderBy = { [prismaField]: report.sortDir === 'asc' ? 'asc' : 'desc' };
    }

    const [investments, totalCount] = await Promise.all([
      prisma.investment.findMany({
        where,
        select,
        orderBy,
        skip,
        take: pageSize,
      }),
      prisma.investment.count({ where }),
    ]);

    const rows = investments.map(inv => projectRow(inv, columns));

    res.json({
      rows,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (err) {
    console.error('Failed to run report:', err);
    res.status(500).json({ error: 'Failed to run report' });
  }
});

/**
 * GET /api/reports/:id/export?format=csv — Export report results as CSV.
 */
router.get('/api/reports/:id/export', requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid report ID' }); return; }

    const format = (req.query.format as string) || 'csv';
    if (format !== 'csv') {
      res.status(400).json({ error: 'Only CSV export is currently supported' });
      return;
    }

    const report = await prisma.savedReport.findUnique({ where: { id } });
    if (!report) { res.status(404).json({ error: 'Report not found' }); return; }

    const columns: string[] = report.columnsJson ? JSON.parse(report.columnsJson) : [];
    const filters: ReportFilters = report.filtersJson ? JSON.parse(report.filtersJson) : {};

    if (columns.length === 0) {
      res.status(400).json({ error: 'Report has no columns configured' });
      return;
    }

    const where = buildWhereClause(filters, req);
    const { select } = buildSelectAndInclude(columns);

    let orderBy: Prisma.InvestmentOrderByWithRelationInput = { createdAt: 'desc' };
    if (report.sortBy && report.sortBy in COLUMN_TO_PRISMA) {
      const prismaField = COLUMN_TO_PRISMA[report.sortBy];
      orderBy = { [prismaField]: report.sortDir === 'asc' ? 'asc' : 'desc' };
    }

    const investments = await prisma.investment.findMany({
      where,
      select,
      orderBy,
    });

    const rows = investments.map(inv => projectRow(inv, columns));

    // Build CSV
    const headers = columns.map(getColumnLabel);
    const csvLines: string[] = [headers.join(',')];

    for (const row of rows) {
      const values = columns.map(col => {
        const val = row[col];
        if (val == null) return '';
        const str = String(val);
        // Escape CSV values containing commas, quotes, or newlines
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      });
      csvLines.push(values.join(','));
    }

    const csv = csvLines.join('\r\n');
    const filename = `${report.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    console.error('Failed to export report:', err);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

export default router;
