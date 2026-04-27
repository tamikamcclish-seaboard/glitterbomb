import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Resolve the list of segment IDs the current user is allowed to see.
 * Sets req.visibleSegmentIds:
 *   - null = unrestricted (admin or no segments configured)
 *   - number[] = specific segment IDs including children
 */
declare global {
  namespace Express {
    interface Request {
      visibleSegmentIds?: number[] | null;
    }
  }
}

export async function resolveVisibleSegments(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!req.helmUser) {
    req.visibleSegmentIds = null;
    next();
    return;
  }

  // Admins see everything
  if (req.helmUser.role === 'ADMIN' || req.helmUser.systemAdmin) {
    req.visibleSegmentIds = null;
    next();
    return;
  }

  try {
    // Get user's assigned visible segments
    const userVisibleSegments = await prisma.userVisibleSegment.findMany({
      where: { userId: req.helmUser.id },
      select: { segmentId: true },
    });

    // No restrictions configured — see everything
    if (userVisibleSegments.length === 0) {
      req.visibleSegmentIds = null;
      next();
      return;
    }

    // Expand to include child segments
    const parentIds = userVisibleSegments.map(vs => vs.segmentId);
    const children = await prisma.segment.findMany({
      where: { parentId: { in: parentIds } },
      select: { id: true },
    });

    const allIds = new Set([...parentIds, ...children.map(c => c.id)]);
    req.visibleSegmentIds = Array.from(allIds);
  } catch (err) {
    console.error('Failed to resolve visible segments:', err);
    req.visibleSegmentIds = null;
  }

  next();
}

/**
 * Helper: Build a Prisma WHERE clause for segment filtering.
 * Returns undefined if unrestricted (so Prisma ignores it).
 */
export function segmentFilter(req: Request): { segmentId: { in: number[] } } | undefined {
  if (!req.visibleSegmentIds) return undefined;
  return { segmentId: { in: req.visibleSegmentIds } };
}
