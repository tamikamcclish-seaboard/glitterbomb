/**
 * POST /api/compare — compare two contract versions
 */
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import { compareContracts } from '../services/anthropic.local.js';
export async function compareRoute(req, res) {
    try {
        const { baseText, compareText, baseName, compareName } = req.body;
        if (!baseText?.trim() || !compareText?.trim()) {
            res.status(400).json({ error: 'Both baseText and compareText are required' });
            return;
        }
        const bName = baseName || 'Base Version';
        const cName = compareName || 'Compare Version';
        console.log(`  Comparing: "${bName}" (${baseText.length} chars) vs "${cName}" (${compareText.length} chars)...`);
        // Call Claude
        const aiResult = await compareContracts(baseText, compareText, bName, cName);
        const result = {
            id: `compare-${uuidv4().slice(0, 8)}`,
            timestamp: new Date(),
            baseVersion: {
                name: bName,
                hash: createHash('sha256').update(baseText).digest('hex').slice(0, 12),
            },
            compareVersion: {
                name: cName,
                hash: createHash('sha256').update(compareText).digest('hex').slice(0, 12),
            },
            changes: (aiResult.changes || []).map((c, i) => ({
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
        console.log(`  Comparison complete: ${result.summary.totalChanges} changes (${result.summary.riskWorsened} worsened)`);
        res.json(result);
    }
    catch (error) {
        console.error('  Comparison failed:', error);
        res.status(500).json({
            error: 'Comparison failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
//# sourceMappingURL=compare.js.map