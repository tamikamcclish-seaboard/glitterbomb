import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

/** Write an audit log entry. */
async function auditLog(
  userId: number | null,
  action: string,
  entityType: string,
  entityId: number | null,
  oldValues?: unknown,
  newValues?: unknown,
  ipAddress?: string,
): Promise<void> {
  await prisma.auditLog.create({
    data: {
      userId,
      action,
      entityType,
      entityId,
      oldValues: oldValues ? JSON.stringify(oldValues) : null,
      newValues: newValues ? JSON.stringify(newValues) : null,
      ipAddress: ipAddress ?? null,
    },
  });
}

/** Map lookup table param to Prisma delegate. */
const LOOKUP_TABLES = ['costCategories', 'attachmentTypes', 'investmentSizes', 'investmentRationales'] as const;
type LookupTable = (typeof LOOKUP_TABLES)[number];

function getLookupDelegate(table: LookupTable) {
  switch (table) {
    case 'costCategories':
      return prisma.costCategory;
    case 'attachmentTypes':
      return prisma.attachmentType;
    case 'investmentSizes':
      return prisma.investmentSize;
    case 'investmentRationales':
      return prisma.investmentRationale;
  }
}

/** Convert Prisma Decimal fields to numbers for JSON serialization. */
function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

// ═══════════════════════════════════════════════
// USER MANAGEMENT
// ═══════════════════════════════════════════════

/**
 * GET /api/settings/users — List users with pagination.
 */
router.get('/api/settings/users', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 25));
    const skip = (page - 1) * pageSize;

    const where: Prisma.UserWhereInput = {};

    if (req.query.role) {
      where.role = req.query.role as string;
    }
    if (req.query.isActive !== undefined) {
      where.isActive = req.query.isActive === 'true';
    }
    if (req.query.search) {
      const search = req.query.search as string;
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          title: true,
          role: true,
          isActive: true,
          systemAdmin: true,
          lastLoginAt: true,
          segmentId: true,
          departmentId: true,
          segment: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      data: users,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    console.error('Failed to list users:', err);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

/**
 * GET /api/settings/users/:id — Get single user with visible segments and groups.
 */
router.get('/api/settings/users/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        segment: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        visibleSegments: {
          include: { segment: { select: { id: true, name: true } } },
        },
        groups: {
          include: { group: { select: { id: true, name: true } } },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (err) {
    console.error('Failed to fetch user:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * POST /api/settings/users — Create user.
 */
router.post('/api/settings/users', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { email, firstName, lastName, title, role, segmentId, departmentId, isActive, visibleSegmentIds } = req.body;

    if (!email || !firstName || !lastName || !role) {
      res.status(400).json({ error: 'email, firstName, lastName, and role are required' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'A user with this email already exists' });
      return;
    }

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          firstName,
          lastName,
          title: title ?? null,
          role,
          segmentId: segmentId ?? null,
          departmentId: departmentId ?? null,
          isActive: isActive ?? true,
        },
      });

      if (Array.isArray(visibleSegmentIds) && visibleSegmentIds.length > 0) {
        await tx.userVisibleSegment.createMany({
          data: visibleSegmentIds.map((sid: number) => ({
            userId: created.id,
            segmentId: sid,
          })),
        });
      }

      return created;
    });

    await auditLog(
      req.helmUser!.id,
      'CREATE',
      'User',
      user.id,
      null,
      { email, firstName, lastName, role },
      req.ip,
    );

    res.status(201).json(user);
  } catch (err) {
    console.error('Failed to create user:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

/**
 * PUT /api/settings/users/:id — Update user.
 */
router.put('/api/settings/users/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { email, firstName, lastName, title, role, segmentId, departmentId, isActive, visibleSegmentIds } = req.body;

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: {
          ...(email !== undefined && { email }),
          ...(firstName !== undefined && { firstName }),
          ...(lastName !== undefined && { lastName }),
          ...(title !== undefined && { title }),
          ...(role !== undefined && { role }),
          ...(segmentId !== undefined && { segmentId }),
          ...(departmentId !== undefined && { departmentId }),
          ...(isActive !== undefined && { isActive }),
        },
      });

      if (Array.isArray(visibleSegmentIds)) {
        await tx.userVisibleSegment.deleteMany({ where: { userId: id } });
        if (visibleSegmentIds.length > 0) {
          await tx.userVisibleSegment.createMany({
            data: visibleSegmentIds.map((sid: number) => ({
              userId: id,
              segmentId: sid,
            })),
          });
        }
      }

      return updated;
    });

    await auditLog(
      req.helmUser!.id,
      'UPDATE',
      'User',
      id,
      { email: existing.email, firstName: existing.firstName, lastName: existing.lastName, role: existing.role, isActive: existing.isActive },
      { email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, isActive: user.isActive },
      req.ip,
    );

    res.json(user);
  } catch (err) {
    console.error('Failed to update user:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

/**
 * POST /api/settings/users/:id/toggle — Toggle active status.
 */
router.post('/api/settings/users/:id/toggle', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    await auditLog(
      req.helmUser!.id,
      'TOGGLE_ACTIVE',
      'User',
      id,
      { isActive: existing.isActive },
      { isActive: user.isActive },
      req.ip,
    );

    res.json(user);
  } catch (err) {
    console.error('Failed to toggle user status:', err);
    res.status(500).json({ error: 'Failed to toggle user status' });
  }
});

// ═══════════════════════════════════════════════
// REMINDER SETTINGS
// ═══════════════════════════════════════════════

/**
 * GET /api/settings/reminders — Get reminder settings (singleton, create with defaults if not exists).
 */
router.get('/api/settings/reminders', requireAuth, requireAdmin, async (_req: Request, res: Response) => {
  try {
    let settings = await prisma.reminderSettings.findFirst();
    if (!settings) {
      settings = await prisma.reminderSettings.create({
        data: {
          remindersEnabled: false,
          notifyOnNewApproval: true,
          overdueReminderEnabled: true,
          overdueDays: 14,
          reminderFrequencyDays: 3,
        },
      });
    }
    res.json(settings);
  } catch (err) {
    console.error('Failed to fetch reminder settings:', err);
    res.status(500).json({ error: 'Failed to fetch reminder settings' });
  }
});

/**
 * PUT /api/settings/reminders — Update reminder settings.
 */
router.put('/api/settings/reminders', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { remindersEnabled, notifyOnNewApproval, overdueReminderEnabled, overdueDays, reminderFrequencyDays } = req.body;

    // Ensure singleton exists
    let existing = await prisma.reminderSettings.findFirst();
    if (!existing) {
      existing = await prisma.reminderSettings.create({
        data: {
          remindersEnabled: false,
          notifyOnNewApproval: true,
          overdueReminderEnabled: true,
          overdueDays: 14,
          reminderFrequencyDays: 3,
        },
      });
    }

    const settings = await prisma.reminderSettings.update({
      where: { id: existing.id },
      data: {
        ...(remindersEnabled !== undefined && { remindersEnabled }),
        ...(notifyOnNewApproval !== undefined && { notifyOnNewApproval }),
        ...(overdueReminderEnabled !== undefined && { overdueReminderEnabled }),
        ...(overdueDays !== undefined && { overdueDays }),
        ...(reminderFrequencyDays !== undefined && { reminderFrequencyDays }),
      },
    });

    res.json(settings);
  } catch (err) {
    console.error('Failed to update reminder settings:', err);
    res.status(500).json({ error: 'Failed to update reminder settings' });
  }
});

// ═══════════════════════════════════════════════
// AUDIT LOG
// ═══════════════════════════════════════════════

/**
 * GET /api/settings/audit-log — List audit log entries with pagination and filters.
 */
router.get('/api/settings/audit-log', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 25));
    const skip = (page - 1) * pageSize;

    const where: Prisma.AuditLogWhereInput = {};

    if (req.query.action) {
      where.action = req.query.action as string;
    }
    if (req.query.entityType) {
      where.entityType = req.query.entityType as string;
    }
    if (req.query.userId) {
      where.userId = parseInt(req.query.userId as string);
    }
    if (req.query.dateFrom || req.query.dateTo) {
      where.createdAt = {};
      if (req.query.dateFrom) {
        where.createdAt.gte = new Date(req.query.dateFrom as string);
      }
      if (req.query.dateTo) {
        where.createdAt.lte = new Date(req.query.dateTo as string);
      }
    }

    const [entries, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.json({
      data: entries,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    console.error('Failed to fetch audit log:', err);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

// ═══════════════════════════════════════════════
// LOOKUP TABLES
// ═══════════════════════════════════════════════

/**
 * GET /api/settings/lookups/:table — Get all entries for a lookup table.
 */
router.get('/api/settings/lookups/:table', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const table = req.params.table as LookupTable;
    if (!LOOKUP_TABLES.includes(table)) {
      res.status(400).json({ error: `Invalid lookup table. Must be one of: ${LOOKUP_TABLES.join(', ')}` });
      return;
    }

    const delegate = getLookupDelegate(table) as any;
    const entries = await delegate.findMany({ orderBy: { sortOrder: 'asc' } });

    // Serialize Decimal fields for investmentSizes
    if (table === 'investmentSizes') {
      const serialized = entries.map((e: any) => ({
        ...e,
        minAmount: decimalToNumber(e.minAmount),
        maxAmount: decimalToNumber(e.maxAmount),
      }));
      res.json(serialized);
      return;
    }

    res.json(entries);
  } catch (err) {
    console.error('Failed to fetch lookup entries:', err);
    res.status(500).json({ error: 'Failed to fetch lookup entries' });
  }
});

/**
 * POST /api/settings/lookups/:table — Create lookup entry.
 */
router.post('/api/settings/lookups/:table', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const table = req.params.table as LookupTable;
    if (!LOOKUP_TABLES.includes(table)) {
      res.status(400).json({ error: `Invalid lookup table. Must be one of: ${LOOKUP_TABLES.join(', ')}` });
      return;
    }

    const delegate = getLookupDelegate(table) as any;
    let data: Record<string, unknown>;

    if (table === 'investmentSizes') {
      const { label, minAmount, maxAmount, sortOrder } = req.body;
      if (!label || minAmount === undefined) {
        res.status(400).json({ error: 'label and minAmount are required for investmentSizes' });
        return;
      }
      data = { label, minAmount, maxAmount: maxAmount ?? null, sortOrder: sortOrder ?? 0 };
    } else if (table === 'investmentRationales') {
      const { text, sortOrder, isActive } = req.body;
      if (!text) {
        res.status(400).json({ error: 'text is required for investmentRationales' });
        return;
      }
      data = { text, sortOrder: sortOrder ?? 0, isActive: isActive ?? true };
    } else {
      const { name, sortOrder, isActive } = req.body;
      if (!name) {
        res.status(400).json({ error: 'name is required' });
        return;
      }
      data = { name, sortOrder: sortOrder ?? 0, isActive: isActive ?? true };
    }

    const entry = await delegate.create({ data });

    // Serialize Decimal fields for investmentSizes
    if (table === 'investmentSizes') {
      res.status(201).json({
        ...entry,
        minAmount: decimalToNumber(entry.minAmount),
        maxAmount: decimalToNumber(entry.maxAmount),
      });
      return;
    }

    res.status(201).json(entry);
  } catch (err) {
    console.error('Failed to create lookup entry:', err);
    res.status(500).json({ error: 'Failed to create lookup entry' });
  }
});

/**
 * PUT /api/settings/lookups/:table/:id — Update lookup entry.
 */
router.put('/api/settings/lookups/:table/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const table = req.params.table as LookupTable;
    if (!LOOKUP_TABLES.includes(table)) {
      res.status(400).json({ error: `Invalid lookup table. Must be one of: ${LOOKUP_TABLES.join(', ')}` });
      return;
    }

    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid ID' });
      return;
    }

    const delegate = getLookupDelegate(table) as any;
    let data: Record<string, unknown>;

    if (table === 'investmentSizes') {
      const { label, minAmount, maxAmount, sortOrder } = req.body;
      data = {
        ...(label !== undefined && { label }),
        ...(minAmount !== undefined && { minAmount }),
        ...(maxAmount !== undefined && { maxAmount }),
        ...(sortOrder !== undefined && { sortOrder }),
      };
    } else if (table === 'investmentRationales') {
      const { text, sortOrder, isActive } = req.body;
      data = {
        ...(text !== undefined && { text }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isActive !== undefined && { isActive }),
      };
    } else {
      const { name, sortOrder, isActive } = req.body;
      data = {
        ...(name !== undefined && { name }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isActive !== undefined && { isActive }),
      };
    }

    const entry = await delegate.update({ where: { id }, data });

    if (table === 'investmentSizes') {
      res.json({
        ...entry,
        minAmount: decimalToNumber(entry.minAmount),
        maxAmount: decimalToNumber(entry.maxAmount),
      });
      return;
    }

    res.json(entry);
  } catch (err) {
    console.error('Failed to update lookup entry:', err);
    res.status(500).json({ error: 'Failed to update lookup entry' });
  }
});

/**
 * DELETE /api/settings/lookups/:table/:id — Delete lookup entry.
 */
router.delete('/api/settings/lookups/:table/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const table = req.params.table as LookupTable;
    if (!LOOKUP_TABLES.includes(table)) {
      res.status(400).json({ error: `Invalid lookup table. Must be one of: ${LOOKUP_TABLES.join(', ')}` });
      return;
    }

    const id = parseInt(req.params.id as string);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid ID' });
      return;
    }

    const delegate = getLookupDelegate(table) as any;
    await delegate.delete({ where: { id } });

    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete lookup entry:', err);
    res.status(500).json({ error: 'Failed to delete lookup entry' });
  }
});

export default router;
