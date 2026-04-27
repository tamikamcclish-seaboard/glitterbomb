/**
 * Document comparison service
 * Compares two versions of a document to find changes in clauses, terms, and risk.
 */

export interface ComparisonResult {
  id: string;
  timestamp: Date;
  baseVersion: VersionInfo;
  compareVersion: VersionInfo;
  changes: ClauseChange[];
  summary: ComparisonSummary;
}

export interface VersionInfo {
  name: string;
  source: 'current' | 'uploaded' | 'previous';
  wordCount: number;
  extractedAt: Date;
}

export interface ClauseChange {
  id: string;
  sectionNumber: string;
  sectionTitle: string;
  changeType: ChangeType;
  baseText: string;
  compareText: string;
  riskImpact: RiskImpact;
  explanation: string;
  significance: 'minor' | 'moderate' | 'major';
}

export enum ChangeType {
  Added = 'added',
  Removed = 'removed',
  Modified = 'modified',
  Unchanged = 'unchanged',
}

export enum RiskImpact {
  Improved = 'improved',
  Neutral = 'neutral',
  Worsened = 'worsened',
}

export interface ComparisonSummary {
  totalChanges: number;
  added: number;
  removed: number;
  modified: number;
  riskImproved: number;
  riskWorsened: number;
  riskNeutral: number;
  overallAssessment: string;
}

class CompareService {
  private apiBaseUrl =
    (typeof process !== 'undefined' && process.env?.API_BASE_URL) ||
    (typeof window !== 'undefined' ? `${window.location.origin}/api` : '/api');

  /**
   * Compare current document with an uploaded version.
   * Calls POST /api/compare on the backend.
   * Errors propagate to the caller for proper UI handling.
   */
  async compareDocuments(
    baseText: string,
    compareText: string,
    baseName: string = 'Current Document',
    compareName: string = 'Previous Version'
  ): Promise<ComparisonResult> {
    const response = await fetch(`${this.apiBaseUrl}/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseText, compareText, baseName, compareName }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(
        errorBody.message || `Comparison failed (HTTP ${response.status})`
      );
    }

    return await response.json();
  }

  /**
   * Read text from a File object (.txt or .docx)
   */
  async readFileText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  private generateMockComparison(
    _baseText: string,
    _compareText: string,
    baseName: string,
    compareName: string
  ): ComparisonResult {
    const changes: ClauseChange[] = [
      {
        id: 'change-1',
        sectionNumber: '7.1',
        sectionTitle: 'Limitation of Liability',
        changeType: ChangeType.Modified,
        baseText:
          "Provider's total liability under this Agreement shall not exceed fifty thousand dollars ($50,000).",
        compareText:
          "Provider's total liability under this Agreement shall not exceed two hundred fifty thousand dollars ($250,000).",
        riskImpact: RiskImpact.Improved,
        explanation:
          'Liability cap increased from $50,000 to $250,000. Still below our preferred $500K floor, but a significant improvement.',
        significance: 'major',
      },
      {
        id: 'change-2',
        sectionNumber: '8.2',
        sectionTitle: 'Termination Notice Period',
        changeType: ChangeType.Modified,
        baseText:
          'Either party may terminate this Agreement with fifteen (15) days written notice.',
        compareText:
          'Either party may terminate this Agreement with thirty (30) days written notice.',
        riskImpact: RiskImpact.Improved,
        explanation:
          'Termination notice period increased from 15 days to 30 days. Meets our minimum requirement.',
        significance: 'moderate',
      },
      {
        id: 'change-3',
        sectionNumber: '4',
        sectionTitle: 'Intellectual Property',
        changeType: ChangeType.Unchanged,
        baseText:
          'All intellectual property created by Provider in the performance of Services shall be the sole and exclusive property of Provider.',
        compareText:
          'All intellectual property created by Provider in the performance of Services shall be the sole and exclusive property of Provider.',
        riskImpact: RiskImpact.Neutral,
        explanation: 'No change detected. IP assignment to Provider remains unfavorable.',
        significance: 'minor',
      },
      {
        id: 'change-4',
        sectionNumber: '5.3',
        sectionTitle: 'Data Protection',
        changeType: ChangeType.Added,
        baseText: '',
        compareText:
          'Provider shall comply with all applicable data protection laws, including GDPR and CCPA, and shall implement appropriate technical and organizational measures to protect personal data.',
        riskImpact: RiskImpact.Improved,
        explanation:
          'New data protection clause added. This addresses a gap in the original agreement.',
        significance: 'major',
      },
      {
        id: 'change-5',
        sectionNumber: '6.2',
        sectionTitle: 'Indemnification Cap',
        changeType: ChangeType.Removed,
        baseText:
          'Indemnification obligations shall be limited to direct damages only and shall not exceed the total fees paid.',
        compareText: '',
        riskImpact: RiskImpact.Worsened,
        explanation:
          'Indemnification cap removed. This means unlimited indemnification exposure, which increases risk.',
        significance: 'major',
      },
    ];

    const summary: ComparisonSummary = {
      totalChanges: changes.filter((c) => c.changeType !== ChangeType.Unchanged).length,
      added: changes.filter((c) => c.changeType === ChangeType.Added).length,
      removed: changes.filter((c) => c.changeType === ChangeType.Removed).length,
      modified: changes.filter((c) => c.changeType === ChangeType.Modified).length,
      riskImproved: changes.filter((c) => c.riskImpact === RiskImpact.Improved).length,
      riskWorsened: changes.filter((c) => c.riskImpact === RiskImpact.Worsened).length,
      riskNeutral: changes.filter((c) => c.riskImpact === RiskImpact.Neutral).length,
      overallAssessment:
        'The revised version shows material improvements in liability cap and termination terms, but the removal of the indemnification cap introduces new risk that should be negotiated.',
    };

    return {
      id: `compare-${Date.now()}`,
      timestamp: new Date(),
      baseVersion: {
        name: baseName,
        source: 'current',
        wordCount: 850,
        extractedAt: new Date(),
      },
      compareVersion: {
        name: compareName,
        source: 'uploaded',
        wordCount: 920,
        extractedAt: new Date(),
      },
      changes,
      summary,
    };
  }
}

export const compareService = new CompareService();
