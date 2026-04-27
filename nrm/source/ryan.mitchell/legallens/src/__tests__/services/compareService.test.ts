/**
 * Tests for the compare service
 */

import { compareService } from '../../services/compareService';

describe('compareService', () => {
  it('returns a comparison result', async () => {
    const result = await compareService.compareDocuments(
      'Original document text for comparison testing purposes and validation.',
      'Modified document text for comparison testing and updated validation.'
    );

    expect(result).toBeDefined();
    expect(result.id).toMatch(/^compare-/);
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(result.changes).toBeInstanceOf(Array);
    expect(result.changes.length).toBeGreaterThan(0);
    expect(result.summary).toBeDefined();
  });

  it('summary has correct numeric fields', async () => {
    const result = await compareService.compareDocuments('doc1', 'doc2');

    const { summary } = result;
    expect(summary.totalChanges).toBeGreaterThanOrEqual(0);
    expect(summary.added).toBeGreaterThanOrEqual(0);
    expect(summary.removed).toBeGreaterThanOrEqual(0);
    expect(summary.modified).toBeGreaterThanOrEqual(0);
    expect(summary.totalChanges).toBe(
      summary.added + summary.removed + summary.modified
    );
  });

  it('changes have required fields', async () => {
    const result = await compareService.compareDocuments('original', 'modified');

    for (const change of result.changes) {
      expect(change.id).toBeTruthy();
      expect(change.sectionTitle).toBeTruthy();
      expect(change.changeType).toBeTruthy();
      expect(['modified', 'added', 'removed', 'unchanged']).toContain(change.changeType);
    }
  });

  it('version info is populated', async () => {
    const result = await compareService.compareDocuments('v1', 'v2');

    expect(result.baseVersion).toBeDefined();
    expect(result.compareVersion).toBeDefined();
    expect(result.baseVersion.name).toBeTruthy();
    expect(result.compareVersion.name).toBeTruthy();
  });

  it('risk impact field is valid', async () => {
    const result = await compareService.compareDocuments('original', 'modified');
    const validImpacts = ['improved', 'worsened', 'neutral'];

    for (const change of result.changes) {
      expect(validImpacts).toContain(change.riskImpact);
    }
  });
});
