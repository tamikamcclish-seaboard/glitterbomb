/**
 * POST /api/analyze — analyze a contract document
 *
 * Receives contract text, sends it to Azure OpenAI for analysis,
 * saves results to Fabric, and returns the AnalysisResult.
 */

import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import { analyzeContract } from '../services/openai.js';
import { saveAnalysisHistory } from '../services/fabric.js';
import { AnalysisResult, AnalysisRequest } from '../models/types.js';

async function analyzeHandler(
  req: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    const body = (await req.json()) as AnalysisRequest;

    if (!body.content || body.content.trim().length < 50) {
      return {
        status: 200,
        jsonBody: emptyResult(),
      };
    }

    context.log(`Analyzing document (${body.content.length} chars)`);

    // Call Azure OpenAI
    const aiResult = await analyzeContract(body.content);

    // Build the full AnalysisResult
    const analysisId = `analysis-${uuidv4().slice(0, 8)}`;
    const documentHash = `sha256:${createHash('sha256').update(body.content).digest('hex').slice(0, 16)}`;

    const result: AnalysisResult = {
      id: analysisId,
      timestamp: new Date(),
      summary: {
        overall: aiResult.summary.overall,
        score: aiResult.summary.score,
        dimensions: aiResult.summary.dimensions,
        clausesAnalyzed: aiResult.summary.clausesAnalyzed,
        clausesFlagged: aiResult.summary.clausesFlagged,
        explanation: aiResult.summary.explanation,
      },
      clauses: (aiResult.clauses || []).map((c: any, i: number) => ({
        id: `clause-${i + 1}`,
        sectionNumber: c.sectionNumber,
        sectionTitle: c.sectionTitle,
        text: c.text,
        category: c.category,
        riskLevel: c.riskLevel,
        confidence: c.confidence || 0.85,
        explanation: c.explanation,
        issues: c.issues || [],
        recommendedAction: c.recommendedAction,
        suggestedClauseId: c.suggestedClauseId,
        suggestedLanguage: c.suggestedLanguage,
        fallbackOptions: c.fallbackOptions || [],
        startOffset: 0,
        endOffset: 0,
      })),
      metadata: {
        parties: aiResult.metadata?.parties || [],
        dates: aiResult.metadata?.dates || [],
        amounts: aiResult.metadata?.amounts || [],
        definedTerms: aiResult.metadata?.definedTerms || [],
        documentHash,
      },
    };

    // Persist to Fabric for audit trail and Power BI reporting
    try {
      await saveAnalysisHistory(
        analysisId,
        documentHash,
        result.summary.score,
        result.summary.overall,
        result.summary.clausesAnalyzed,
        result.summary.clausesFlagged,
        JSON.stringify(result),
        'system' // TODO: extract from auth token
      );
    } catch (dbError) {
      // Log but don't fail the request — analysis still succeeded
      context.warn('Failed to save analysis history to Fabric:', dbError);
    }

    return {
      status: 200,
      jsonBody: result,
    };
  } catch (error) {
    context.error('Analysis failed:', error);
    return {
      status: 500,
      jsonBody: {
        error: 'Analysis failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

function emptyResult(): AnalysisResult {
  return {
    id: `analysis-${Date.now()}`,
    timestamp: new Date(),
    summary: {
      overall: 'low' as any,
      score: 0,
      dimensions: [],
      clausesAnalyzed: 0,
      clausesFlagged: 0,
      explanation: 'No contract content detected. Open a contract document and run analysis again.',
    },
    clauses: [],
    metadata: {
      parties: [],
      dates: [],
      amounts: [],
      definedTerms: [],
      documentHash: `sha256:empty-${Date.now()}`,
    },
  };
}

app.http('analyze', {
  methods: ['POST'],
  authLevel: 'anonymous', // TODO: switch to 'function' or use Entra ID auth
  handler: analyzeHandler,
});
