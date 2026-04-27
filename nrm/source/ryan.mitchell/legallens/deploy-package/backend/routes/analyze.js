/**
 * POST /api/analyze — analyze a contract document
 */
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import { analyzeContract } from '../services/anthropic.local.js';
import { saveAnalysisHistory } from '../services/clauseStore.js';
export async function analyzeRoute(req, res) {
    try {
        const { content, options } = req.body;
        if (!content || content.trim().length < 50) {
            res.json(emptyResult());
            return;
        }
        console.log(`  Analyzing document (${content.length} chars)...`);
        // Call Claude
        const aiResult = await analyzeContract(content);
        // Build the full AnalysisResult
        const analysisId = `analysis-${uuidv4().slice(0, 8)}`;
        const documentHash = `sha256:${createHash('sha256').update(content).digest('hex').slice(0, 16)}`;
        // Check if Claude detected this is NOT a contract
        const documentType = aiResult.documentType || 'contract';
        const isNonContract = documentType === 'non-contract';
        if (isNonContract) {
            console.log(`  Document is not a contract: ${aiResult.documentDescription || 'unknown type'}`);
        }
        const result = {
            id: analysisId,
            timestamp: new Date(),
            documentType,
            documentDescription: aiResult.documentDescription,
            summary: {
                overall: aiResult.summary?.overall || (isNonContract ? 'low' : 'medium'),
                score: aiResult.summary?.score || (isNonContract ? 0 : 50),
                dimensions: aiResult.summary?.dimensions || [],
                clausesAnalyzed: aiResult.summary?.clausesAnalyzed || 0,
                clausesFlagged: aiResult.summary?.clausesFlagged || 0,
                explanation: aiResult.summary?.explanation || (isNonContract
                    ? 'This document does not appear to be a contract. LegalLens is designed to analyze commercial contracts.'
                    : 'Analysis complete.'),
            },
            clauses: (aiResult.clauses || []).map((c, i) => ({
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
            })).sort((a, b) => {
                // Sort clauses in document order:
                //  1) Standard numbered sections (1, 3.2, 12.1) first, in numeric order
                //  2) Non-numeric sections (SLA Section 1, Appendix A, etc.) after, alphabetically
                const sA = String(a.sectionNumber || '');
                const sB = String(b.sectionNumber || '');
                const isNumA = /^\d/.test(sA);
                const isNumB = /^\d/.test(sB);
                // Numbered sections come before non-numbered
                if (isNumA && !isNumB)
                    return -1;
                if (!isNumA && isNumB)
                    return 1;
                // Both non-numeric: sort alphabetically
                if (!isNumA && !isNumB)
                    return sA.localeCompare(sB);
                // Both numeric: compare segment by segment (2.1 < 3 < 10.2)
                const partsA = sA.split('.').map(Number);
                const partsB = sB.split('.').map(Number);
                for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
                    const na = partsA[i] || 0;
                    const nb = partsB[i] || 0;
                    if (na !== nb)
                        return na - nb;
                }
                return 0;
            }),
            metadata: {
                parties: aiResult.metadata?.parties || [],
                dates: aiResult.metadata?.dates || [],
                amounts: aiResult.metadata?.amounts || [],
                definedTerms: aiResult.metadata?.definedTerms || [],
                documentHash,
            },
            classification: aiResult.classification || null,
            playbook: aiResult.playbook || null,
        };
        // Save to local history
        try {
            saveAnalysisHistory({
                id: analysisId,
                documentHash,
                score: result.summary.score,
                riskLevel: result.summary.overall,
                clausesAnalyzed: result.summary.clausesAnalyzed,
                clausesFlagged: result.summary.clausesFlagged,
                timestamp: new Date(),
            });
        }
        catch (err) {
            console.warn('  Failed to save analysis history:', err);
        }
        console.log(`  Analysis complete: ${result.summary.clausesAnalyzed} clauses, ${result.summary.clausesFlagged} flagged, score ${result.summary.score}`);
        res.json(result);
    }
    catch (error) {
        console.error('  Analysis failed:', error);
        res.status(500).json({
            error: 'Analysis failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
function emptyResult() {
    return {
        id: `analysis-empty-${Date.now()}`,
        timestamp: new Date(),
        summary: {
            overall: 'low',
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
//# sourceMappingURL=analyze.js.map