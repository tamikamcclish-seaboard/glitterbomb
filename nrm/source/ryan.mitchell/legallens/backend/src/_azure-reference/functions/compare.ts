/**
 * POST /api/compare — compare two contract versions
 */

import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import { compareContracts } from '../services/openai.js';
import { CompareRequest, ComparisonResult } from '../models/types.js';

async function compareHandler(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    const body = (await req.json()) as CompareRequest;

    if (!body.baseText?.trim() || !body.compareText?.trim()) {
      return {
        status: 400,
        jsonBody: { error: 'Both baseText and compareText are required' },
      };
    }

    const baseName = body.baseName || 'Base Version';
    const compareName = body.compareName || 'Compare Version';

    context.log(
      `Comparing: "${baseName}" (${body.baseText.length} chars) vs "${compareName}" (${body.compareText.length} chars)`
    );

    // Call Azure OpenAI
    const aiResult = await compareContracts(
      body.baseText,
      body.compareText,
      baseName,
      compareName
    );

    const result: ComparisonResult = {
      id: `compare-${uuidv4().slice(0, 8)}`,
      timestamp: new Date(),
      baseVersion: {
        name: baseName,
        hash: createHash('sha256').update(body.baseText).digest('hex').slice(0, 12),
      },
      compareVersion: {
        name: compareName,
        hash: createHash('sha256').update(body.compareText).digest('hex').slice(0, 12),
      },
      changes: (aiResult.changes || []).map((c: any, i: number) => ({
        id: `change-${i + 1}`,
        sectionNumber: c.sectionNumber,
        sectionTitle: c.sectionTitle,
        changeType: c.changeType,
        riskImpact: c.riskImpact,
        significance: c.significance,
        baseText: c.baseText,
        compareText: c.compareText,
        explanation: c.explanation,
      })),
      summary: {
        totalChanges: aiResult.summary?.totalChanges || 0,
        added: aiResult.summary?.added || 0,
        removed: aiResult.summary?.removed || 0,
        modified: aiResult.summary?.modified || 0,
        riskImproved: aiResult.summary?.riskImproved || 0,
        riskWorsened: aiResult.summary?.riskWorsened || 0,
        overallAssessment: aiResult.summary?.overallAssessment || 'Comparison complete.',
      },
    };

    return { status: 200, jsonBody: result };
  } catch (error) {
    context.error('Comparison failed:', error);
    return {
      status: 500,
      jsonBody: {
        error: 'Comparison failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

app.http('compare', {
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: compareHandler,
});
