import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const prisma = new PrismaClient();
const router = Router();

// ─── Segments ───

/**
 * GET /api/segments — Get all active segments as a flat list.
 * Query params: ?tree=true to get nested hierarchy.
 */
router.get('/api/segments', requireAuth, async (req, res) => {
  try {
    const segments = await prisma.segment.findMany({
      where: {
        isActive: true,
        ...(req.visibleSegmentIds ? { id: { in: req.visibleSegmentIds } } : {}),
      },
      orderBy: { name: 'asc' },
      include: {
        parent: { select: { id: true, name: true, code: true } },
      },
    });

    if (req.query.tree === 'true') {
      // Build nested tree
      const map = new Map(segments.map(s => [s.id, { ...s, children: [] as typeof segments }]));
      const roots: typeof segments = [];
      for (const seg of map.values()) {
        if (seg.parentId && map.has(seg.parentId)) {
          map.get(seg.parentId)!.children.push(seg);
        } else {
          roots.push(seg);
        }
      }
      res.json(roots);
    } else {
      res.json(segments);
    }
  } catch (err) {
    console.error('Failed to fetch segments:', err);
    res.status(500).json({ error: 'Failed to fetch segments' });
  }
});

/**
 * GET /api/segments/:id — Get a single segment with children.
 */
router.get('/api/segments/:id', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const segment = await prisma.segment.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true, code: true } },
        children: { select: { id: true, name: true, code: true, isActive: true } },
        departments: { select: { id: true, name: true } },
      },
    });
    if (!segment) {
      res.status(404).json({ error: 'Segment not found' });
      return;
    }
    res.json(segment);
  } catch (err) {
    console.error('Failed to fetch segment:', err);
    res.status(500).json({ error: 'Failed to fetch segment' });
  }
});

/**
 * POST /api/segments — Create a segment (admin only).
 */
router.post('/api/segments', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, code, parentId, color, currency, salesTaxRate, incomeTaxRate, discountRate } = req.body;
    if (!name || !code) {
      res.status(400).json({ error: 'name and code are required' });
      return;
    }
    const segment = await prisma.segment.create({
      data: {
        name,
        code,
        parentId: parentId || null,
        color: color || null,
        currency: currency || 'USD',
        salesTaxRate: salesTaxRate ?? null,
        incomeTaxRate: incomeTaxRate ?? null,
        discountRate: discountRate ?? null,
      },
    });
    res.status(201).json(segment);
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Segment name or code already exists' });
      return;
    }
    console.error('Failed to create segment:', err);
    res.status(500).json({ error: 'Failed to create segment' });
  }
});

/**
 * PUT /api/segments/:id — Update a segment (admin only).
 */
router.put('/api/segments/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const segment = await prisma.segment.update({
      where: { id },
      data: req.body,
    });
    res.json(segment);
  } catch (err: any) {
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Segment not found' });
      return;
    }
    console.error('Failed to update segment:', err);
    res.status(500).json({ error: 'Failed to update segment' });
  }
});

// ─── Departments ───

/**
 * GET /api/departments — Get all departments, optionally filtered by segment.
 */
router.get('/api/departments', requireAuth, async (req, res) => {
  try {
    const segmentId = req.query.segmentId ? parseInt(req.query.segmentId as string) : undefined;
    const departments = await prisma.department.findMany({
      where: segmentId ? { segmentId } : {},
      orderBy: { name: 'asc' },
      include: {
        segment: { select: { id: true, name: true, code: true } },
      },
    });
    res.json(departments);
  } catch (err) {
    console.error('Failed to fetch departments:', err);
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

/**
 * POST /api/departments — Create a department (admin only).
 */
router.post('/api/departments', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, segmentId } = req.body;
    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    const department = await prisma.department.create({
      data: { name, segmentId: segmentId || null },
    });
    res.status(201).json(department);
  } catch (err) {
    console.error('Failed to create department:', err);
    res.status(500).json({ error: 'Failed to create department' });
  }
});

// ─── Groups ───

/**
 * GET /api/groups — Get all groups with member count.
 */
router.get('/api/groups', requireAuth, async (req, res) => {
  try {
    const groups = await prisma.group.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { members: true } },
      },
    });
    res.json(groups.map(g => ({
      ...g,
      memberCount: g._count.members,
      _count: undefined,
    })));
  } catch (err) {
    console.error('Failed to fetch groups:', err);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

/**
 * GET /api/groups/:id — Get a group with its members.
 */
router.get('/api/groups/:id', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
          },
        },
      },
    });
    if (!group) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    res.json({
      ...group,
      members: group.members.map(m => m.user),
    });
  } catch (err) {
    console.error('Failed to fetch group:', err);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

/**
 * POST /api/groups — Create a group (admin only).
 */
router.post('/api/groups', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, groupType, memberIds } = req.body;
    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    const group = await prisma.group.create({
      data: {
        name,
        description: description || null,
        groupType: groupType || null,
        members: memberIds?.length
          ? { create: memberIds.map((userId: number) => ({ userId })) }
          : undefined,
      },
    });
    res.status(201).json(group);
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Group name already exists' });
      return;
    }
    console.error('Failed to create group:', err);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

/**
 * PUT /api/groups/:id — Update a group (admin only).
 */
router.put('/api/groups/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const { name, description, groupType } = req.body;
    const group = await prisma.group.update({
      where: { id },
      data: { name, description, groupType },
    });
    res.json(group);
  } catch (err: any) {
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    console.error('Failed to update group:', err);
    res.status(500).json({ error: 'Failed to update group' });
  }
});

export default router;
