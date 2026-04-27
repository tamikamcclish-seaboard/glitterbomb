/**
 * PUT /api/library/{id} — update a clause
 * DELETE /api/library/{id} — delete a clause
 */

import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { getClauseById, updateClause, deleteClause } from '../services/fabric.js';
import { CreateClauseInput } from '../models/types.js';

async function libraryItemHandler(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    const id = req.params.id;
    if (!id) {
      return { status: 400, jsonBody: { error: 'Missing clause ID' } };
    }

    if (req.method === 'GET') {
      const clause = await getClauseById(id);
      if (!clause) {
        return { status: 404, jsonBody: { error: 'Clause not found' } };
      }
      return { status: 200, jsonBody: clause };
    }

    if (req.method === 'PUT') {
      const body = (await req.json()) as Partial<CreateClauseInput>;
      const updated = await updateClause(id, body);
      if (!updated) {
        return { status: 404, jsonBody: { error: 'Clause not found' } };
      }
      context.log(`Updated clause: ${id}`);
      return { status: 200, jsonBody: updated };
    }

    if (req.method === 'DELETE') {
      const deleted = await deleteClause(id);
      if (!deleted) {
        return { status: 404, jsonBody: { error: 'Clause not found' } };
      }
      context.log(`Deleted clause: ${id}`);
      return { status: 200, jsonBody: { success: true } };
    }

    return { status: 405, jsonBody: { error: 'Method not allowed' } };
  } catch (error) {
    context.error('Library item endpoint error:', error);
    return {
      status: 500,
      jsonBody: {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

app.http('libraryItem', {
  methods: ['GET', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  route: 'library/{id}',
  handler: libraryItemHandler,
});
