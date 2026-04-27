import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

// ─── GET /api/user-views ───
router.get('/api/user-views', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const views = await prisma.userView.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    const result = views.map((v) => ({
      id: v.id,
      userId: v.userId,
      name: v.name,
      filters: v.filtersJson ? JSON.parse(v.filtersJson) : {},
      isDefault: v.isDefault,
      createdAt: v.createdAt,
    }));
    res.json(result);
  } catch (err) {
    console.error('Failed to fetch user views:', err);
    res.status(500).json({ error: 'Failed to fetch user views' });
  }
});

// ─── POST /api/user-views ───
router.post('/api/user-views', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const { name, filters } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Name is required' });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ error: 'Name must be 100 characters or less' });
    }

    const view = await prisma.userView.create({
      data: {
        userId,
        name: name.trim(),
        filtersJson: filters ? JSON.stringify(filters) : null,
      },
    });
    res.status(201).json({
      id: view.id,
      userId: view.userId,
      name: view.name,
      filters: view.filtersJson ? JSON.parse(view.filtersJson) : {},
      isDefault: view.isDefault,
      createdAt: view.createdAt,
    });
  } catch (err) {
    console.error('Failed to create user view:', err);
    res.status(500).json({ error: 'Failed to create user view' });
  }
});

// ─── PUT /api/user-views/:id ───
router.put('/api/user-views/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const viewId = parseInt(req.params.id as string);
    if (isNaN(viewId)) {
      return res.status(400).json({ error: 'Invalid view ID' });
    }

    const existing = await prisma.userView.findUnique({ where: { id: viewId } });
    if (!existing) {
      return res.status(404).json({ error: 'View not found' });
    }
    if (existing.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { name, filters } = req.body;
    const data: { name?: string; filtersJson?: string | null } = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({ error: 'Name is required' });
      }
      if (name.trim().length > 100) {
        return res.status(400).json({ error: 'Name must be 100 characters or less' });
      }
      data.name = name.trim();
    }
    if (filters !== undefined) {
      data.filtersJson = filters ? JSON.stringify(filters) : null;
    }

    const view = await prisma.userView.update({ where: { id: viewId }, data });
    res.json({
      id: view.id,
      userId: view.userId,
      name: view.name,
      filters: view.filtersJson ? JSON.parse(view.filtersJson) : {},
      isDefault: view.isDefault,
      createdAt: view.createdAt,
    });
  } catch (err) {
    console.error('Failed to update user view:', err);
    res.status(500).json({ error: 'Failed to update user view' });
  }
});

// ─── DELETE /api/user-views/:id ───
router.delete('/api/user-views/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const viewId = parseInt(req.params.id as string);
    if (isNaN(viewId)) {
      return res.status(400).json({ error: 'Invalid view ID' });
    }

    const existing = await prisma.userView.findUnique({ where: { id: viewId } });
    if (!existing) {
      return res.status(404).json({ error: 'View not found' });
    }
    if (existing.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.userView.delete({ where: { id: viewId } });
    res.status(204).send();
  } catch (err) {
    console.error('Failed to delete user view:', err);
    res.status(500).json({ error: 'Failed to delete user view' });
  }
});

// ─── PATCH /api/user-views/:id/default ───
router.patch('/api/user-views/:id/default', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.helmUser!.id;
    const viewId = parseInt(req.params.id as string);
    if (isNaN(viewId)) {
      return res.status(400).json({ error: 'Invalid view ID' });
    }

    const existing = await prisma.userView.findUnique({ where: { id: viewId } });
    if (!existing) {
      return res.status(404).json({ error: 'View not found' });
    }
    if (existing.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const view = await prisma.$transaction(async (tx) => {
      await tx.userView.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
      return tx.userView.update({
        where: { id: viewId },
        data: { isDefault: true },
      });
    });

    res.json({
      id: view.id,
      userId: view.userId,
      name: view.name,
      filters: view.filtersJson ? JSON.parse(view.filtersJson) : {},
      isDefault: view.isDefault,
      createdAt: view.createdAt,
    });
  } catch (err) {
    console.error('Failed to set default view:', err);
    res.status(500).json({ error: 'Failed to set default view' });
  }
});

export default router;
