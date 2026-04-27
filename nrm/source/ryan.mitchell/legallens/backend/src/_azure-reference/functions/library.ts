/**
 * GET /api/library — list clause library entries
 * POST /api/library — create a new clause
 */

import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { getClauses, searchClauses, createClause } from '../services/fabric.js';
import { ClauseCategory, CreateClauseInput } from '../models/types.js';

async function libraryHandler(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    if (req.method === 'GET') {
      return await handleGet(req, context);
    }

    if (req.method === 'POST') {
      return await handleCreate(req, context);
    }

    return { status: 405, jsonBody: { error: 'Method not allowed' } };
  } catch (error) {
    context.error('Library endpoint error:', error);
    return {
      status: 500,
      jsonBody: {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

async function handleGet(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const category = req.query.get('category') as ClauseCategory | null;
  const search = req.query.get('search');

  let entries;
  if (search) {
    entries = await searchClauses(search);
    if (category) {
      entries = entries.filter((e) => e.category === category);
    }
  } else {
    entries = await getClauses(category || undefined);
  }

  context.log(`Returning ${entries.length} library entries`);
  return { status: 200, jsonBody: entries };
}

async function handleCreate(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const body = (await req.json()) as CreateClauseInput;

  if (!body.title?.trim() || !body.text?.trim()) {
    return {
      status: 400,
      jsonBody: { error: 'Title and text are required' },
    };
  }

  const clause = await createClause(body, 'system'); // TODO: extract user from auth token
  context.log(`Created clause: ${clause.id}`);

  return { status: 201, jsonBody: clause };
}

app.http('library', {
  methods: ['GET', 'POST'],
  authLevel: 'anonymous',
  handler: libraryHandler,
});
