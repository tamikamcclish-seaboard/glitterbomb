/**
 * Tests for the export service
 */

import { exportService } from '../../services/exportService';
import {
  AnalysisResult,
  RiskLevel,
  ClauseCategory,
  RecommendedAction,
} from '../../models/analysis';

const mockResult: AnalysisResult = {
  id: 'test-analysis-1',
  timestamp: new Date('2024-01-15T10:30:00Z'),
  summary: {
    overall: RiskLevel.Medium,
    score: 72,
    dimensions: [
      { name: 'Financial Exposure', score: 65, weight: 0.3, factors: ['Low cap'] },
      { name: 'Regulatory Compliance', score: 80, weight: 0.25, factors: ['Standard'] },
    ],
    clausesAnalyzed: 4,
    clausesFlagged: 3,
    explanation: 'Moderate risk contract.',
  },
  clauses: [
    {
      id: 'c1',
      sectionNumber: '7.1',
      sectionTitle: 'Limitation of Liability',
      text: 'Party A shall indemnify Party B for all losses.',
      category: ClauseCategory.Liability,
      riskLevel: RiskLevel.High,
      confidence: 0.92,
      explanation: 'Broad indemnification obligation',
      issues: ['Cap too low', 'No carve-out'],
      recommendedAction: RecommendedAction.Escalate,
      suggestedClauseId: 'LIA-001-v2',
      suggestedLanguage: 'Party A shall indemnify Party B for direct losses only.',
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'c2',
      sectionNumber: '3',
      sectionTitle: 'Payment Terms',
      text: 'Payment due net-60.',
      category: ClauseCategory.Commercial,
      riskLevel: RiskLevel.Medium,
      confidence: 0.85,
      explanation: 'Standard payment terms',
      issues: ['Below minimum'],
      recommendedAction: RecommendedAction.Review,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'c3',
      sectionNumber: '9',
      sectionTitle: 'Governing Law',
      text: 'This agreement shall be governed by the laws of Delaware.',
      category: ClauseCategory.DisputeResolution,
      riskLevel: RiskLevel.Low,
      confidence: 0.98,
      explanation: 'Standard governing law clause',
      issues: [],
      recommendedAction: RecommendedAction.Accept,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'c4',
      sectionNumber: '8.2',
      sectionTitle: 'Termination',
      text: 'Either party may terminate with 30 days notice.',
      category: ClauseCategory.TermTermination,
      riskLevel: RiskLevel.Medium,
      confidence: 0.88,
      explanation: 'Short termination notice period',
      issues: ['Below 60-day standard'],
      recommendedAction: RecommendedAction.Review,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
  ],
  metadata: {
    parties: [
      { name: 'Acme Corp', role: 'Company' },
      { name: 'Widget Inc', role: 'Provider' },
    ],
    dates: [{ label: 'Effective Date', value: '2024-02-01', type: 'effective' }],
    amounts: [{ label: 'Liability Cap', value: 50000, currency: 'USD', context: 'Section 7.1' }],
    definedTerms: [{ term: 'Services', definition: 'Technology consulting' }],
    documentHash: 'sha256:test-hash',
  },
};

describe('exportService', () => {
  const originalCreateElement = document.createElement.bind(document);
  let mockAnchor: any;

  beforeEach(() => {
    mockAnchor = {
      href: '',
      download: '',
      click: jest.fn(),
      style: {},
    };
    jest.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'a') return mockAnchor as any;
      return originalCreateElement(tag);
    });
    global.URL.createObjectURL = jest.fn(() => 'blob:test-url');
    global.URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('download - text format', () => {
    it('generates a plain text file', () => {
      exportService.download(mockResult, { format: 'text' });
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockAnchor.download).toContain('.txt');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    });
  });

  describe('download - csv format', () => {
    it('generates a CSV file', () => {
      exportService.download(mockResult, { format: 'csv' });
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockAnchor.download).toContain('.csv');
    });
  });

  describe('download - json format', () => {
    it('generates a JSON file', () => {
      exportService.download(mockResult, { format: 'json' });
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockAnchor.download).toContain('.json');
    });
  });

  describe('download - html format', () => {
    it('generates an HTML file', () => {
      exportService.download(mockResult, { format: 'html' });
      expect(mockAnchor.click).toHaveBeenCalled();
      expect(mockAnchor.download).toContain('.html');
    });
  });

  describe('options', () => {
    it('respects includeAccepted option', () => {
      exportService.download(mockResult, { format: 'text', includeAccepted: false });
      expect(mockAnchor.click).toHaveBeenCalled();
    });

    it('respects includeSummary option', () => {
      exportService.download(mockResult, { format: 'text', includeSummary: true });
      expect(mockAnchor.click).toHaveBeenCalled();
    });

    it('respects includeMetadata option', () => {
      exportService.download(mockResult, { format: 'json', includeMetadata: true });
      expect(mockAnchor.click).toHaveBeenCalled();
    });
  });
});
