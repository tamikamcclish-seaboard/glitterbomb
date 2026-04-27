import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { requireRole, requireAdmin } from '../middleware/roles';
import { ApprovalEngine } from '../services/approvalEngine';

const prisma = new PrismaClient();
const router = Router();

// ─── Helpers ───

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  return Number(value);
}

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
  if (result.costLines) {
    result.costLines = result.costLines.map((cl: any) => ({
      ...cl,
      amount: decimalToNumber(cl.amount),
    }));
  }
  return result;
}

// ─── Workflow Actions ───

/** POST /api/investments/:id/submit — Submit for approval */
router.post('/api/investments/:id/submit', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const user = req.helmUser!;

    // Only requestor or admin can submit
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { requestorId: true },
    });
    if (!investment) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }
    if (investment.requestorId !== user.id && !user.systemAdmin && user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only the requestor or an admin can submit this investment' });
      return;
    }

    const result = await ApprovalEngine.submit(investmentId, user.id);

    // Auto-seed default checklist items if none exist
    const existingItems = await prisma.investmentChecklistItem.count({ where: { investmentId } });
    if (existingItems === 0) {
      const defaults = [
        'Rationale / business justification provided',
        'Cost estimates detailed',
        'Vendor quotes or bids attached',
        'Financial analysis complete (ROI/NPV/IRR)',
      ];
      await prisma.investmentChecklistItem.createMany({
        data: defaults.map((label, i) => ({
          investmentId,
          label,
          sortOrder: i,
        })),
      });
    }

    res.json(result);
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/approve — Approve current step */
router.post('/api/investments/:id/approve', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    const result = await ApprovalEngine.processAction(investmentId, req.helmUser!, 'APPROVED', comment);
    res.json(result);
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404
      : err.message.includes('not authorized') ? 403
      : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/reject — Deny/reject */
router.post('/api/investments/:id/reject', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    if (!comment || typeof comment !== 'string' || comment.trim().length === 0) {
      res.status(400).json({ error: 'A comment is required when rejecting' });
      return;
    }

    const result = await ApprovalEngine.processAction(investmentId, req.helmUser!, 'REJECTED', comment.trim());
    res.json(result);
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404
      : err.message.includes('not authorized') ? 403
      : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/return — Remand/return to requestor */
router.post('/api/investments/:id/return', requireAuth, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    if (!comment || typeof comment !== 'string' || comment.trim().length === 0) {
      res.status(400).json({ error: 'A comment is required when returning an investment' });
      return;
    }

    const result = await ApprovalEngine.processAction(investmentId, req.helmUser!, 'RETURNED', comment.trim());
    res.json(result);
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404
      : err.message.includes('not authorized') ? 403
      : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/force-approve — Force approve (admin only) */
router.post('/api/investments/:id/force-approve', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    await ApprovalEngine.forceApprove(investmentId, req.helmUser!.id, comment);
    res.json({ status: 'APPROVED', forceApproved: true });
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/close — Close investment (admin only) */
router.post('/api/investments/:id/close', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    await ApprovalEngine.close(investmentId, req.helmUser!.id, comment);
    res.json({ status: 'CLOSED' });
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/** POST /api/investments/:id/invalidate — Invalidate (admin only) */
router.post('/api/investments/:id/invalidate', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const investmentId = parseInt(req.params.id as string);
    if (isNaN(investmentId)) {
      res.status(400).json({ error: 'Invalid investment ID' });
      return;
    }

    const { comment } = req.body;
    await ApprovalEngine.invalidate(investmentId, req.helmUser!.id, comment);
    res.json({ status: 'INVALIDATED' });
  } catch (err: any) {
    const status = err.message.includes('not found') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

// ─── Pending Approvals ───

/** GET /api/approvals/pending — Get investments pending current user's approval */
router.get('/api/approvals/pending', requireAuth, async (req: Request, res: Response) => {
  try {
    const investments = await ApprovalEngine.getPendingApprovals(req.helmUser!);
    res.json(investments.map(serializeInvestment));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Approval Route Management (Admin) ───

/** GET /api/approval-routes — List all approval routes */
router.get('/api/approval-routes', requireAuth, requireRole('ADMIN', 'FINANCE'), async (_req: Request, res: Response) => {
  try {
    const routes = await prisma.approvalRoute.findMany({
      include: {
        steps: { orderBy: { stepOrder: 'asc' } },
        thresholds: { orderBy: { minAmount: 'asc' } },
        segment: { select: { id: true, name: true, code: true } },
      },
      orderBy: { name: 'asc' },
    });
    res.json(routes.map(r => ({
      ...r,
      thresholds: r.thresholds.map(t => ({
        ...t,
        minAmount: decimalToNumber(t.minAmount as any),
        maxAmount: decimalToNumber(t.maxAmount as any),
      })),
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/** GET /api/approval-routes/:id — Get a single route with full details */
router.get('/api/approval-routes/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const routeId = parseInt(req.params.id as string);
    if (isNaN(routeId)) {
      res.status(400).json({ error: 'Invalid route ID' });
      return;
    }

    const route = await prisma.approvalRoute.findUnique({
      where: { id: routeId },
      include: {
        steps: {
          orderBy: { stepOrder: 'asc' },
          include: {
            approver: { select: { id: true, firstName: true, lastName: true, email: true } },
            group: { select: { id: true, name: true } },
          },
        },
        thresholds: { orderBy: { minAmount: 'asc' } },
        segment: { select: { id: true, name: true, code: true } },
      },
    });
    if (!route) {
      res.status(404).json({ error: 'Approval route not found' });
      return;
    }

    res.json({
      ...route,
      thresholds: route.thresholds.map(t => ({
        ...t,
        minAmount: decimalToNumber(t.minAmount as any),
        maxAmount: decimalToNumber(t.maxAmount as any),
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/** POST /api/approval-routes — Create a route (admin only) */
router.post('/api/approval-routes', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { name, description, segmentId, isActive, steps, thresholds } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'Route name is required' });
      return;
    }
    if (!steps || !Array.isArray(steps) || steps.length === 0) {
      res.status(400).json({ error: 'At least one step is required' });
      return;
    }

    const route = await prisma.$transaction(async (tx) => {
      const created = await tx.approvalRoute.create({
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          segmentId: segmentId ?? null,
          isActive: isActive ?? true,
          steps: {
            create: steps.map((s: any) => ({
              stepOrder: s.stepOrder,
              stepName: s.stepName,
              approverId: s.approverId ?? null,
              approverRole: s.approverRole ?? null,
              groupId: s.groupId ?? null,
              approvalMode: s.approvalMode ?? 'any',
              isRequired: s.isRequired ?? true,
            })),
          },
          thresholds: thresholds?.length ? {
            create: thresholds.map((t: any) => ({
              minAmount: t.minAmount,
              maxAmount: t.maxAmount ?? null,
              requiredStep: t.requiredStep,
              description: t.description ?? null,
            })),
          } : undefined,
        },
        include: {
          steps: { orderBy: { stepOrder: 'asc' } },
          thresholds: { orderBy: { minAmount: 'asc' } },
        },
      });
      return created;
    });

    res.status(201).json({
      ...route,
      thresholds: route.thresholds.map(t => ({
        ...t,
        minAmount: decimalToNumber(t.minAmount as any),
        maxAmount: decimalToNumber(t.maxAmount as any),
      })),
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'An approval route with this name already exists' });
      return;
    }
    res.status(500).json({ error: err.message });
  }
});

/** PUT /api/approval-routes/:id — Update a route (admin only) */
router.put('/api/approval-routes/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const routeId = parseInt(req.params.id as string);
    if (isNaN(routeId)) {
      res.status(400).json({ error: 'Invalid route ID' });
      return;
    }

    const existing = await prisma.approvalRoute.findUnique({ where: { id: routeId } });
    if (!existing) {
      res.status(404).json({ error: 'Approval route not found' });
      return;
    }

    const { name, description, segmentId, isActive, steps, thresholds } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'Route name is required' });
      return;
    }
    if (!steps || !Array.isArray(steps) || steps.length === 0) {
      res.status(400).json({ error: 'At least one step is required' });
      return;
    }

    const route = await prisma.$transaction(async (tx) => {
      // Delete existing steps and thresholds, then recreate
      await tx.approvalRouteStep.deleteMany({ where: { routeId } });
      await tx.approvalThreshold.deleteMany({ where: { routeId } });

      const updated = await tx.approvalRoute.update({
        where: { id: routeId },
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          segmentId: segmentId ?? null,
          isActive: isActive ?? true,
          steps: {
            create: steps.map((s: any) => ({
              stepOrder: s.stepOrder,
              stepName: s.stepName,
              approverId: s.approverId ?? null,
              approverRole: s.approverRole ?? null,
              groupId: s.groupId ?? null,
              approvalMode: s.approvalMode ?? 'any',
              isRequired: s.isRequired ?? true,
            })),
          },
          thresholds: thresholds?.length ? {
            create: thresholds.map((t: any) => ({
              minAmount: t.minAmount,
              maxAmount: t.maxAmount ?? null,
              requiredStep: t.requiredStep,
              description: t.description ?? null,
            })),
          } : undefined,
        },
        include: {
          steps: { orderBy: { stepOrder: 'asc' } },
          thresholds: { orderBy: { minAmount: 'asc' } },
        },
      });
      return updated;
    });

    res.json({
      ...route,
      thresholds: route.thresholds.map(t => ({
        ...t,
        minAmount: decimalToNumber(t.minAmount as any),
        maxAmount: decimalToNumber(t.maxAmount as any),
      })),
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'An approval route with this name already exists' });
      return;
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
