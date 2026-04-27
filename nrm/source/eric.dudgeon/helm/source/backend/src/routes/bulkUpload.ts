import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/roles';
import multer from 'multer';
import * as XLSX from 'xlsx';

const prisma = new PrismaClient();
const router = Router();
const fileUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const VALID_CATEGORIES = [
  'COMPLIANCE',
  'EQUITY_CONTRIBUTION',
  'EXPANSION',
  'IT',
  'PROFIT_IMPROVEMENT',
  'REPLACEMENT',
  'UNBUDGETED_IDEA',
];

const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'];

const TEMPLATE_COLUMNS = [
  'Title',
  'Description',
  'Organization Code',
  'Category',
  'Requested Amount',
  'Fiscal Year',
  'Priority',
  'Vendor',
  'Requested Start Date',
  'Requested End Date',
  'Duration (Months)',
];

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

interface RowResult {
  row: number;
  title: string;
  status: 'created' | 'error';
  arNumber?: string;
  errors?: string[];
}

/** GET /api/investments/upload/template — Download Excel template */
router.get(
  '/api/investments/upload/template',
  requireAuth,
  (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();

    // Data sheet with example row
    const wsData = [
      TEMPLATE_COLUMNS,
      [
        'Example: New Processing Line',
        'Install new processing line at Guymon',
        'GUY',
        'EXPANSION',
        1500000,
        2026,
        'high',
        'Vendor Inc',
        '2026-03-01',
        '2026-12-31',
        12,
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = TEMPLATE_COLUMNS.map((col) => ({
      wch: Math.max(col.length + 2, 18),
    }));
    XLSX.utils.book_append_sheet(wb, ws, 'Investments');

    // Instructions sheet
    const instrData = [
      ['HELM Bulk Investment Upload Instructions'],
      [''],
      ['Required Fields: Title, Organization Code, Category, Requested Amount, Fiscal Year'],
      ['Optional Fields: Description, Priority, Vendor, Requested Start Date, Requested End Date, Duration (Months)'],
      [''],
      [`Valid Categories: ${VALID_CATEGORIES.join(', ')}`],
      [`Valid Priorities: ${VALID_PRIORITIES.join(', ')} (default: medium)`],
      ['Date Format: YYYY-MM-DD'],
      ['Organization Code: Must match an existing segment code in the system'],
    ];
    const instrWs = XLSX.utils.aoa_to_sheet(instrData);
    instrWs['!cols'] = [{ wch: 80 }];
    XLSX.utils.book_append_sheet(wb, instrWs, 'Instructions');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="HELM_Investment_Upload_Template.xlsx"',
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.send(buffer);
  },
);

/** POST /api/investments/upload — Bulk upload from Excel */
router.post(
  '/api/investments/upload',
  requireAuth,
  requireRole('ADMIN', 'FINANCE'),
  fileUpload.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }

      const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      if (!ws) {
        res.status(400).json({ error: 'Empty workbook' });
        return;
      }

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
      if (rows.length === 0) {
        res.status(400).json({ error: 'No data rows found' });
        return;
      }
      if (rows.length > 500) {
        res.status(400).json({ error: 'Maximum 500 rows per upload' });
        return;
      }

      // Preload segments for code lookup
      const segments = await prisma.segment.findMany({
        select: { id: true, code: true },
      });
      const segmentByCode = new Map(
        segments.map((s) => [s.code.toUpperCase(), s.id]),
      );

      const userId = req.helmUser!.id;
      const results: RowResult[] = [];
      let created = 0;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2; // Excel row (1-indexed header + data)
        const errors: string[] = [];

        const title = String(row['Title'] ?? '').trim();
        const description =
          String(row['Description'] ?? '').trim() || null;
        const orgCode = String(row['Organization Code'] ?? '')
          .trim()
          .toUpperCase();
        const category = String(row['Category'] ?? '')
          .trim()
          .toUpperCase();
        const requestedAmount = Number(row['Requested Amount']);
        const fiscalYear = Number(row['Fiscal Year']);
        const priority = String(row['Priority'] ?? 'medium')
          .trim()
          .toLowerCase();
        const vendor =
          String(row['Vendor'] ?? '').trim() || null;
        const startDate = row['Requested Start Date']
          ? String(row['Requested Start Date']).trim()
          : null;
        const endDate = row['Requested End Date']
          ? String(row['Requested End Date']).trim()
          : null;
        const durationMonths = row['Duration (Months)']
          ? Number(row['Duration (Months)'])
          : null;

        // Validate required fields
        if (!title) errors.push('Title is required');
        if (!orgCode) {
          errors.push('Organization Code is required');
        } else if (!segmentByCode.has(orgCode)) {
          errors.push(`Organization code "${orgCode}" not found`);
        }
        if (!VALID_CATEGORIES.includes(category)) {
          errors.push(`Invalid category "${category}"`);
        }
        if (isNaN(requestedAmount) || requestedAmount < 0) {
          errors.push('Invalid requested amount');
        }
        if (
          isNaN(fiscalYear) ||
          fiscalYear < 2000 ||
          fiscalYear > 2100
        ) {
          errors.push('Invalid fiscal year');
        }
        if (!VALID_PRIORITIES.includes(priority)) {
          errors.push(`Invalid priority "${priority}"`);
        }

        if (errors.length > 0) {
          results.push({
            row: rowNum,
            title: title || '(empty)',
            status: 'error',
            errors,
          });
          continue;
        }

        try {
          const segmentId = segmentByCode.get(orgCode)!;
          const arNumber = await generateArNumber(fiscalYear);

          await prisma.investment.create({
            data: {
              title,
              arNumber,
              description,
              segmentId,
              category,
              requestedAmount,
              fiscalYear,
              priority,
              status: 'UNSUBMITTED',
              vendor,
              requestedStartDate: startDate
                ? new Date(startDate)
                : null,
              requestedEndDate: endDate
                ? new Date(endDate)
                : null,
              plannedDurationMonths: durationMonths,
              requestorId: userId,
              createdById: userId,
              lastModifiedById: userId,
            },
          });

          results.push({
            row: rowNum,
            title,
            status: 'created',
            arNumber,
          });
          created++;
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : 'Database error';
          results.push({
            row: rowNum,
            title,
            status: 'error',
            errors: [message],
          });
        }
      }

      res.json({
        total: rows.length,
        created,
        failed: rows.length - created,
        results,
      });
    } catch (err) {
      console.error('Bulk upload failed:', err);
      res.status(500).json({ error: 'Bulk upload failed' });
    }
  },
);

export default router;
