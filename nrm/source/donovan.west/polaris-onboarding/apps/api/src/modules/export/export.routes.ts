/**
 * @module export-routes
 * Read-only export endpoints for Fabric integration.
 * Secured via EXPORT_API_KEY header — not SWA auth.
 *
 * GET /api/v1/export/requests  — all onboarding requests (with approver emails)
 * GET /api/v1/export/pending   — requests with status='pending' and email_sent_at IS NULL
 * GET /api/v1/export/approved  — requests with status='approved' and email_sent_at IS NULL
 * PATCH /api/v1/export/mark-sent — marks records as email_sent_at = now
 *
 * All GET endpoints accept optional query params:
 *   ?since=2026-04-01T00:00:00Z  — only records with submitted_at >= value
 *   ?until=2026-04-08T23:59:59Z  — only records with submitted_at <= value
 *   ?domain=Live                  — only records whose security group belongs to this domain
 */
import { Router, Request, Response, NextFunction } from 'express';
import type { DbAdapter } from '../../db/db-adapter.js';
import { config } from '../../utils/config.js';
import { logger } from '../../utils/logger.js';

/** Middleware: reject requests without a valid X-Export-Key header. */
function requireExportKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers['x-export-key'] as string | undefined;
  if (!config.exportApiKey) {
    res.status(503).json({ code: 'NOT_CONFIGURED', message: 'Export API key is not configured' });
    return;
  }
  if (!key || key !== config.exportApiKey) {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Invalid or missing X-Export-Key header' });
    return;
  }
  next();
}

/** Parse optional since/until/domain query params into SQL fragments + bind values. */
function parseFilters(req: Request): { clauses: string[]; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const since = req.query.since as string | undefined;
  const until = req.query.until as string | undefined;
  const domain = req.query.domain as string | undefined;
  if (since) {
    if (isNaN(Date.parse(since))) throw new Error('Invalid since date');
    clauses.push('r.submitted_at >= ?');
    params.push(new Date(since).toISOString());
  }
  if (until) {
    if (isNaN(Date.parse(until))) throw new Error('Invalid until date');
    clauses.push('r.submitted_at <= ?');
    params.push(new Date(until).toISOString());
  }
  if (domain) {
    clauses.push('d.name = ?');
    params.push(domain);
  }
  return { clauses, params };
}

export function createExportRouter(db: DbAdapter): Router {
  const router = Router();
  router.use(requireExportKey);

  const SELECT_FIELDS = `
    r.id, r.first_name, r.last_name, r.email, r.phone, r.locations,
    r.contract_company_name, r.security_group_id, r.security_group_name,
    r.submitted_at, r.submitted_by, r.status, r.approval_token,
    r.approved_at, r.approved_by, r.updated_at, r.email_sent_at,
    d.name AS domain_name
  `;

  const FROM_CLAUSE = `
    FROM onboarding_requests r
    LEFT JOIN security_groups sg ON r.security_group_id = sg.id
    LEFT JOIN domains d ON sg.domain_id = d.id
  `;

  /**
   * GET /requests
   * Returns all onboarding requests with approver emails.
   */
  router.get('/requests', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clauses, params } = parseFilters(req);
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = await db.query<Record<string, unknown>>(
        `SELECT ${SELECT_FIELDS} ${FROM_CLAUSE} ${where} ORDER BY r.submitted_at DESC`,
        params
      );

      const results = [];
      for (const row of rows) {
        const approvers = await db.query<{ email: string }>(
          'SELECT email FROM security_group_approvers WHERE security_group_id = ?',
          [row.security_group_id]
        );
        results.push({
          ...row,
          approver_emails: approvers.map((a) => a.email),
        });
      }

      logger.info(`Export: ${results.length} total requests returned`, { module: 'export' });
      res.json(results);
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /pending
   * Returns onboarding requests with status='pending' that Fabric hasn't picked up yet.
   * Includes the approver emails for each request's security group.
   */
  router.get('/pending', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clauses, params } = parseFilters(req);
      const extraWhere = clauses.length ? `AND ${clauses.join(' AND ')}` : '';
      const rows = await db.query<Record<string, unknown>>(
        `SELECT ${SELECT_FIELDS} ${FROM_CLAUSE} WHERE r.status = 'pending' AND r.email_sent_at IS NULL ${extraWhere} ORDER BY r.submitted_at ASC`,
        params
      );

      // Attach approver emails for each request
      const results = [];
      for (const row of rows) {
        const approvers = await db.query<{ email: string }>(
          'SELECT email FROM security_group_approvers WHERE security_group_id = ?',
          [row.security_group_id]
        );
        results.push({
          ...row,
          approver_emails: approvers.map((a) => a.email),
        });
      }

      logger.info(`Export: ${results.length} pending requests returned`, { module: 'export' });
      res.json(results);
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /approved
   * Returns onboarding requests with status='approved' that Fabric hasn't picked up yet.
   */
  router.get('/approved', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clauses, params } = parseFilters(req);
      const extraWhere = clauses.length ? `AND ${clauses.join(' AND ')}` : '';
      const rows = await db.query<Record<string, unknown>>(
        `SELECT ${SELECT_FIELDS} ${FROM_CLAUSE} WHERE r.status = 'approved' AND r.email_sent_at IS NULL ${extraWhere} ORDER BY r.approved_at ASC`,
        params
      );
      logger.info(`Export: ${rows.length} approved requests returned`, { module: 'export' });
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  /**
   * PATCH /mark-sent
   * Body: { ids: number[] }
   * Sets email_sent_at = now for the given request IDs.
   * Fabric calls this after successfully sending emails.
   */
  router.patch('/mark-sent', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ids: number[] = req.body?.ids;
      if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => typeof id === 'number')) {
        res.status(400).json({ code: 'BAD_REQUEST', message: 'Body must contain { ids: number[] }' });
        return;
      }
      const now = new Date().toISOString();
      const placeholders = ids.map(() => '?').join(',');
      const result = await db.run(
        `UPDATE onboarding_requests SET email_sent_at = ?, updated_at = ? WHERE id IN (${placeholders}) AND email_sent_at IS NULL`,
        [now, now, ...ids]
      );
      logger.info(`Export: marked ${result.changes} requests as sent`, { module: 'export', ids });
      res.json({ updated: result.changes });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
