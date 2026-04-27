import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Types ───

export interface HelmUser {
  id: number;
  role: string;
  systemAdmin: boolean;
}

export interface SubmitResult {
  routeName: string;
  maxRequiredStep: number;
}

export interface ActionResult {
  newStatus: string;
  newStep: number;
  fullyApproved: boolean;
  waitingForOthers?: boolean;
}

// ─── Approval Engine ───

export class ApprovalEngine {

  /**
   * Submit an investment for approval.
   * Finds the applicable route, determines max required step from thresholds,
   * and sets the investment to PENDING.
   */
  static async submit(investmentId: number, submitterId: number): Promise<SubmitResult> {
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { id: true, segmentId: true, requestedAmount: true, status: true },
    });
    if (!investment) throw new Error('Investment not found');
    if (investment.status !== 'UNSUBMITTED' && investment.status !== 'REMANDED') {
      throw new Error('Only UNSUBMITTED or REMANDED investments can be submitted');
    }

    // Find applicable route: segment-specific first, then global
    const routes = await prisma.approvalRoute.findMany({
      where: {
        isActive: true,
        OR: [
          { segmentId: investment.segmentId },
          { segmentId: null },
        ],
      },
      include: {
        thresholds: true,
        steps: { orderBy: { stepOrder: 'asc' } },
      },
      orderBy: { segmentId: 'desc' }, // segment-specific first (non-null before null)
    });

    // Pick first match (segment-specific wins over global)
    const route =
      routes.find(r => r.segmentId === investment.segmentId) ||
      routes.find(r => r.segmentId === null);
    if (!route) throw new Error('No active approval route found for this segment');
    if (route.steps.length === 0) throw new Error('Approval route has no steps defined');

    // Determine max required step from thresholds
    let maxStep = 1;
    const amount = Number(investment.requestedAmount);
    for (const threshold of route.thresholds) {
      const minAmt = Number(threshold.minAmount);
      const maxAmt = threshold.maxAmount ? Number(threshold.maxAmount) : null;
      if (amount >= minAmt && (maxAmt === null || amount <= maxAmt)) {
        maxStep = Math.max(maxStep, threshold.requiredStep);
      }
    }

    // If no thresholds, use the highest step in the route
    if (route.thresholds.length === 0) {
      maxStep = Math.max(...route.steps.map(s => s.stepOrder));
    }

    await prisma.investment.update({
      where: { id: investmentId },
      data: {
        approvalRouteId: route.id,
        currentStep: 1,
        maxRequiredStep: maxStep,
        status: 'PENDING',
        submittedAt: new Date(),
        lastModifiedById: submitterId,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'submit',
        entityType: 'investment',
        entityId: investmentId,
        userId: submitterId,
        newValues: JSON.stringify({ status: 'PENDING', route: route.name, maxStep }),
      },
    });

    return { routeName: route.name, maxRequiredStep: maxStep };
  }

  /**
   * Process an approval action (APPROVED, REJECTED, RETURNED).
   */
  static async processAction(
    investmentId: number,
    actor: HelmUser,
    actionType: 'APPROVED' | 'REJECTED' | 'RETURNED',
    comment?: string,
  ): Promise<ActionResult> {
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: {
        id: true, status: true, currentStep: true, maxRequiredStep: true,
        approvalRouteId: true, requestedAmount: true,
      },
    });
    if (!investment) throw new Error('Investment not found');
    if (investment.status !== 'PENDING') throw new Error('Investment is not pending approval');
    if (!investment.approvalRouteId) throw new Error('Investment has no approval route');

    // Get current step definition
    const stepDef = await prisma.approvalRouteStep.findFirst({
      where: { routeId: investment.approvalRouteId, stepOrder: investment.currentStep },
      include: { group: { include: { members: { select: { userId: true } } } } },
    });
    if (!stepDef) throw new Error(`Step ${investment.currentStep} not found in route`);

    // Authorization check
    if (!this.isAuthorized(stepDef, actor)) {
      throw new Error('You are not authorized to act on this approval step');
    }

    const oldStatus = investment.status;
    let newStatus = investment.status;
    let newStep = investment.currentStep;
    let fullyApproved = false;

    if (actionType === 'APPROVED') {
      if (stepDef.approvalMode === 'all') {
        // Parallel mode: record individual approval, check if all done
        const allDone = await this.processParallelApproval(investment.id, stepDef, actor, comment);
        if (!allDone) {
          return { newStatus: 'PENDING', newStep, fullyApproved: false, waitingForOthers: true };
        }
      }

      // Record the action
      await prisma.approvalAction.create({
        data: {
          investmentId: investment.id,
          stepOrder: investment.currentStep,
          actorId: actor.id,
          action: 'APPROVED',
          comment: comment ?? null,
        },
      });

      if (investment.currentStep >= investment.maxRequiredStep) {
        // Final step — fully approved
        newStatus = 'APPROVED';
        fullyApproved = true;
        await prisma.investment.update({
          where: { id: investmentId },
          data: {
            status: 'APPROVED',
            approvedAt: new Date(),
            approvedAmount: investment.requestedAmount,
            lastModifiedById: actor.id,
          },
        });
      } else {
        // Advance to next step
        newStep = investment.currentStep + 1;
        await prisma.investment.update({
          where: { id: investmentId },
          data: { currentStep: newStep, lastModifiedById: actor.id },
        });
      }
    } else if (actionType === 'REJECTED') {
      newStatus = 'DENIED';
      await prisma.approvalAction.create({
        data: {
          investmentId: investment.id,
          stepOrder: investment.currentStep,
          actorId: actor.id,
          action: 'REJECTED',
          comment: comment ?? null,
        },
      });
      await prisma.investment.update({
        where: { id: investmentId },
        data: { status: 'DENIED', lastModifiedById: actor.id },
      });
    } else if (actionType === 'RETURNED') {
      newStatus = 'REMANDED';
      newStep = 0;
      await prisma.approvalAction.create({
        data: {
          investmentId: investment.id,
          stepOrder: investment.currentStep,
          actorId: actor.id,
          action: 'RETURNED',
          comment: comment ?? null,
        },
      });
      await prisma.investment.update({
        where: { id: investmentId },
        data: { status: 'REMANDED', currentStep: 0, lastModifiedById: actor.id },
      });
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'approval_action',
        entityType: 'investment',
        entityId: investmentId,
        userId: actor.id,
        oldValues: JSON.stringify({ status: oldStatus }),
        newValues: JSON.stringify({ status: newStatus, action: actionType, step: newStep }),
      },
    });

    return { newStatus, newStep, fullyApproved };
  }

  /**
   * Force-approve an investment (admin only). Skips all remaining steps.
   */
  static async forceApprove(investmentId: number, adminId: number, comment?: string): Promise<void> {
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { id: true, status: true, currentStep: true, requestedAmount: true },
    });
    if (!investment) throw new Error('Investment not found');
    if (investment.status !== 'PENDING') throw new Error('Only PENDING investments can be force-approved');

    await prisma.approvalAction.create({
      data: {
        investmentId,
        stepOrder: investment.currentStep,
        actorId: adminId,
        action: 'APPROVED',
        comment: comment ? `[FORCE APPROVED] ${comment}` : '[FORCE APPROVED]',
      },
    });

    await prisma.investment.update({
      where: { id: investmentId },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
        approvedAmount: investment.requestedAmount,
        forceApproved: true,
        lastModifiedById: adminId,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'force_approve',
        entityType: 'investment',
        entityId: investmentId,
        userId: adminId,
        newValues: JSON.stringify({ status: 'APPROVED', forceApproved: true }),
      },
    });
  }

  /**
   * Close an investment (admin only).
   */
  static async close(investmentId: number, adminId: number, comment?: string): Promise<void> {
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { id: true, status: true },
    });
    if (!investment) throw new Error('Investment not found');
    if (investment.status !== 'APPROVED') throw new Error('Only APPROVED investments can be closed');

    if (comment) {
      await prisma.investmentComment.create({
        data: { investmentId, userId: adminId, body: `[CLOSED] ${comment}`, isSystem: true },
      });
    }

    await prisma.investment.update({
      where: { id: investmentId },
      data: { status: 'CLOSED', closedAt: new Date(), lastModifiedById: adminId },
    });

    await prisma.auditLog.create({
      data: {
        action: 'close',
        entityType: 'investment',
        entityId: investmentId,
        userId: adminId,
        newValues: JSON.stringify({ status: 'CLOSED' }),
      },
    });
  }

  /**
   * Invalidate an investment (admin only).
   */
  static async invalidate(investmentId: number, adminId: number, comment?: string): Promise<void> {
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      select: { id: true, status: true },
    });
    if (!investment) throw new Error('Investment not found');

    if (comment) {
      await prisma.investmentComment.create({
        data: { investmentId, userId: adminId, body: `[INVALIDATED] ${comment}`, isSystem: true },
      });
    }

    await prisma.investment.update({
      where: { id: investmentId },
      data: { status: 'INVALIDATED', lastModifiedById: adminId },
    });

    await prisma.auditLog.create({
      data: {
        action: 'invalidate',
        entityType: 'investment',
        entityId: investmentId,
        userId: adminId,
        newValues: JSON.stringify({ status: 'INVALIDATED' }),
      },
    });
  }

  /**
   * Get all investments pending the given user's approval.
   */
  static async getPendingApprovals(user: HelmUser) {
    const pendingInvestments = await prisma.investment.findMany({
      where: { status: 'PENDING' },
      include: {
        segment: { select: { id: true, name: true, code: true } },
        requestor: { select: { id: true, firstName: true, lastName: true, email: true } },
        approvalRoute: {
          include: {
            steps: {
              include: {
                group: { include: { members: { select: { userId: true } } } },
              },
              orderBy: { stepOrder: 'asc' },
            },
          },
        },
      },
    });

    const result: typeof pendingInvestments = [];
    for (const inv of pendingInvestments) {
      if (!inv.approvalRoute) continue;
      const stepDef = inv.approvalRoute.steps.find(s => s.stepOrder === inv.currentStep);
      if (!stepDef) continue;
      if (!this.isAuthorized(stepDef, user)) continue;

      // For 'all' mode: skip if user already approved this step
      if (stepDef.approvalMode === 'all') {
        const alreadyApproved = await prisma.stepApproval.findUnique({
          where: {
            uq_step_approval: {
              investmentId: inv.id,
              stepOrder: stepDef.stepOrder,
              userId: user.id,
            },
          },
        });
        if (alreadyApproved?.approved) continue;
      }

      result.push(inv);
    }
    return result;
  }

  // ─── Private helpers ───

  private static isAuthorized(
    step: { approverId: number | null; approverRole: string | null; groupId: number | null; group?: { members: { userId: number }[] } | null },
    user: HelmUser,
  ): boolean {
    if (user.systemAdmin) return true;
    if (step.approverId && step.approverId === user.id) return true;
    if (step.approverRole && user.role === step.approverRole) return true;
    if (step.groupId && step.group?.members) {
      if (step.group.members.some(m => m.userId === user.id)) return true;
    }
    return false;
  }

  private static async processParallelApproval(
    investmentId: number,
    stepDef: { stepOrder: number; approverId: number | null; approverRole: string | null; groupId: number | null },
    actor: HelmUser,
    comment?: string,
  ): Promise<boolean> {
    // Upsert this user's approval using the compound unique key
    await prisma.stepApproval.upsert({
      where: {
        uq_step_approval: {
          investmentId,
          stepOrder: stepDef.stepOrder,
          userId: actor.id,
        },
      },
      update: { approved: true, actedAt: new Date(), comment: comment ?? null },
      create: {
        investmentId,
        stepOrder: stepDef.stepOrder,
        userId: actor.id,
        approved: true,
        actedAt: new Date(),
        comment: comment ?? null,
      },
    });

    // Also record in ApprovalAction for audit trail
    await prisma.approvalAction.create({
      data: {
        investmentId,
        stepOrder: stepDef.stepOrder,
        actorId: actor.id,
        action: 'APPROVED',
        comment: comment ?? null,
      },
    });

    // Check if all required users have approved
    const requiredUserIds = await this.getStepRequiredUsers(stepDef);
    const approvedUserIds = new Set(
      (await prisma.stepApproval.findMany({
        where: { investmentId, stepOrder: stepDef.stepOrder, approved: true },
        select: { userId: true },
      })).map(sa => sa.userId),
    );

    return requiredUserIds.every(id => approvedUserIds.has(id));
  }

  private static async getStepRequiredUsers(
    stepDef: { approverId: number | null; approverRole: string | null; groupId: number | null },
  ): Promise<number[]> {
    if (stepDef.approverId) return [stepDef.approverId];
    if (stepDef.groupId) {
      const members = await prisma.userGroup.findMany({
        where: { groupId: stepDef.groupId },
        include: { user: { select: { id: true, isActive: true } } },
      });
      return members.filter(m => m.user.isActive).map(m => m.userId);
    }
    if (stepDef.approverRole) {
      const users = await prisma.user.findMany({
        where: { role: stepDef.approverRole, isActive: true },
        select: { id: true },
      });
      return users.map(u => u.id);
    }
    return [];
  }
}
