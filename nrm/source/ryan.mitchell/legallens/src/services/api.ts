/**
 * API client for LegalLens backend
 *
 * Calls the Express backend at the same origin (served together).
 * Falls back to mock data if the backend is unreachable (e.g. dev without backend).
 */

import {
  AnalysisResult,
  ClauseAnalysis,
  ClauseCategory,
  ContractType,
  DealSide,
  RiskLevel,
  RecommendedAction,
  RiskSummary,
  ApprovalLevel,
  AnalysisOptions,
} from '../models/analysis';

// The API is served from the same origin as the add-in (Express serves both)
const API_BASE_URL =
  process.env.API_BASE_URL || `${window.location.origin}/api`;

/**
 * Analyze a document and return risk assessment.
 * Calls POST /api/analyze on the backend.
 * Errors propagate to the caller for proper UI handling.
 */
export async function analyzeDocument(
  content: string,
  options: Partial<AnalysisOptions> = {}
): Promise<AnalysisResult> {
  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, options }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      errorBody.message || `Analysis failed (HTTP ${response.status})`
    );
  }

  return await response.json();
}

/**
 * Get clause library entries from the backend.
 * Errors propagate to the caller for proper UI handling.
 */
export async function getClauseLibrary(
  category?: ClauseCategory
): Promise<ClauseLibraryEntry[]> {
  const params = new URLSearchParams();
  if (category) params.set('category', category);

  const response = await fetch(`${API_BASE_URL}/library?${params}`);
  if (!response.ok) {
    throw new Error(`Failed to load clause library (HTTP ${response.status})`);
  }

  return await response.json();
}

// --- Mock data generation ---

function simulateDelay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateMockAnalysis(content: string): AnalysisResult {
  const clauses = generateMockClauses(content);
  const flagged = clauses.filter((c) => c.riskLevel !== RiskLevel.Low);

  // If the document is empty or too short, return a clean "no content" result
  const hasContent = content.trim().length >= 50;

  const score = hasContent ? 47 : 0;

  const summary: RiskSummary = {
    overall: !hasContent
      ? RiskLevel.Low
      : flagged.some((c) => c.riskLevel === RiskLevel.Critical)
        ? RiskLevel.Critical
        : flagged.some((c) => c.riskLevel === RiskLevel.High)
          ? RiskLevel.High
          : flagged.length > 0
            ? RiskLevel.Medium
            : RiskLevel.Low,
    score,
    dimensions: hasContent
      ? [
          {
            name: 'Financial Exposure',
            score: 65,
            weight: 0.3,
            factors: ['Liability cap below minimum', 'No mutual limitation'],
          },
          {
            name: 'Regulatory Compliance',
            score: 32,
            weight: 0.25,
            factors: ['Standard governing law', 'No GDPR issues detected'],
          },
          {
            name: 'Operational Impact',
            score: 55,
            weight: 0.2,
            factors: ['Short termination notice', 'Standard payment terms'],
          },
          {
            name: 'Deviation Severity',
            score: 42,
            weight: 0.25,
            factors: ['IP ownership unfavorable', 'Missing mutual indemnification'],
          },
        ]
      : [],
    clausesAnalyzed: clauses.length,
    clausesFlagged: flagged.length,
    explanation: hasContent
      ? 'This contract has moderate risk. Key concerns include a low liability cap, one-sided IP ownership, and a short termination notice period.'
      : 'No contract content detected. Open a contract document and run analysis again.',
  };

  return {
    id: `analysis-${Date.now()}`,
    timestamp: new Date(),
    summary,
    clauses,
    metadata: hasContent
      ? {
          parties: [
            { name: 'Seaboard Foods, LLC', role: 'Company' },
            { name: 'Acme Technology Solutions, Inc.', role: 'Provider' },
          ],
          dates: [
            {
              label: 'Effective Date',
              value: 'January 1, 2026',
              type: 'effective',
            },
          ],
          amounts: [
            {
              label: 'Liability Cap',
              value: 50000,
              currency: 'USD',
              context: 'Section 7.1',
            },
          ],
          definedTerms: [
            {
              term: 'Confidential Information',
              definition: 'Any non-public information disclosed by one party to the other',
            },
            { term: 'Services', definition: 'Technology consulting services described in Exhibit A' },
            { term: 'Agreement', definition: 'This Master Services Agreement' },
          ],
          documentHash: 'sha256:mock-hash-' + Date.now(),
        }
      : {
          parties: [],
          dates: [],
          amounts: [],
          definedTerms: [],
          documentHash: 'sha256:empty-' + Date.now(),
        },
  };
}

function generateMockClauses(content: string): ClauseAnalysis[] {
  const clauses: ClauseAnalysis[] = [];

  // Only generate clauses if content looks like a contract
  if (content.length < 50) return clauses;

  clauses.push(
    {
      id: 'clause-1',
      sectionNumber: '7.1',
      sectionTitle: 'Limitation of Liability',
      text: "Provider's total liability under this Agreement shall not exceed fifty thousand dollars ($50,000).",
      category: ClauseCategory.Liability,
      riskLevel: RiskLevel.High,
      confidence: 0.92,
      explanation:
        'Liability cap of $50,000 is significantly below our minimum acceptable threshold of $500,000. This creates material financial exposure.',
      issues: [
        'Cap at $50K is below minimum ($500K)',
        'No carve-out for gross negligence',
        'Missing mutual limitation',
      ],
      recommendedAction: RecommendedAction.Escalate,
      suggestedClauseId: 'LIA-001-v2',
      suggestedLanguage:
        "Each party's total liability under this Agreement shall not exceed the greater of $500,000 or the total fees paid or payable during the twelve (12) month period preceding the claim.",
      fallbackOptions: [
        {
          tier: 1,
          clauseId: 'LIA-002-v1',
          text: '24-month fee cap with gross negligence carve-out',
          approvalRequired: ApprovalLevel.None,
          tradeoffs: 'Increases cap window from 12 to 24 months',
        },
        {
          tier: 2,
          clauseId: 'LIA-003-v1',
          text: 'Uncap for data breach claims only',
          approvalRequired: ApprovalLevel.LegalLead,
          tradeoffs: 'Removes cap for data breach exposure',
        },
        {
          tier: 3,
          clauseId: 'LIA-004-v1',
          text: 'Uncapped for gross negligence and willful misconduct',
          approvalRequired: ApprovalLevel.GC,
          tradeoffs: 'Full exposure for intentional acts',
        },
      ],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-2',
      sectionNumber: '5.2',
      sectionTitle: 'Indemnification (Confidentiality)',
      text: 'The receiving party shall indemnify and hold harmless the disclosing party from all claims arising from unauthorized disclosure.',
      category: ClauseCategory.Indemnification,
      riskLevel: RiskLevel.Medium,
      confidence: 0.85,
      explanation:
        'Indemnification is one-sided for confidentiality breach. Our standard requires mutual protection.',
      issues: [
        'Missing mutual indemnification',
        'No cap on indemnification liability',
        'No notice and cooperation requirements',
      ],
      recommendedAction: RecommendedAction.Review,
      suggestedClauseId: 'INDEM-001-v3',
      suggestedLanguage:
        'Each party (the "Indemnifying Party") shall defend, indemnify, and hold harmless the other party from and against any third-party claims arising out of the Indemnifying Party\'s breach of confidentiality obligations.',
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-3',
      sectionNumber: '8.2',
      sectionTitle: 'Termination Notice Period',
      text: 'Either party may terminate this Agreement with fifteen (15) days written notice.',
      category: ClauseCategory.TermTermination,
      riskLevel: RiskLevel.Medium,
      confidence: 0.88,
      explanation:
        '15-day termination notice period is below our minimum of 30 days, creating operational risk for transition planning.',
      issues: [
        'Notice period (15 days) below minimum (30 days)',
        'No cure period for material breach',
        'No wind-down provisions',
      ],
      recommendedAction: RecommendedAction.Review,
      suggestedClauseId: 'TERM-002-v1',
      suggestedLanguage:
        'Either party may terminate this Agreement upon sixty (60) days prior written notice. In the event of material breach, the non-breaching party may terminate upon thirty (30) days written notice with a cure period.',
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-4',
      sectionNumber: '4',
      sectionTitle: 'Intellectual Property',
      text: 'All intellectual property created by Provider in the performance of Services shall be the sole and exclusive property of Provider.',
      category: ClauseCategory.IntellectualProperty,
      riskLevel: RiskLevel.High,
      confidence: 0.9,
      explanation:
        'IP clause assigns all work product to Provider. Our standard position requires Company ownership of deliverables created specifically for us.',
      issues: [
        'All work product assigned to Provider',
        'No license-back for Company use',
        'No distinction between pre-existing and new IP',
      ],
      recommendedAction: RecommendedAction.Escalate,
      suggestedClauseId: 'IP-001-v2',
      suggestedLanguage:
        'All deliverables created specifically for Company shall be owned by Company. Provider retains ownership of its pre-existing IP and grants Company a perpetual, royalty-free license.',
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-5',
      sectionNumber: '5.1',
      sectionTitle: 'Confidentiality Duration',
      text: 'Each party agrees to hold in confidence all Confidential Information of the other party for a period of two (2) years following disclosure.',
      category: ClauseCategory.Confidentiality,
      riskLevel: RiskLevel.Low,
      confidence: 0.82,
      explanation:
        '2-year confidentiality period is within acceptable range (minimum 2 years). However, trade secrets should have indefinite protection.',
      issues: ['No indefinite protection for trade secrets'],
      recommendedAction: RecommendedAction.Accept,
      suggestedClauseId: undefined,
      suggestedLanguage: undefined,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-6',
      sectionNumber: '3',
      sectionTitle: 'Payment Terms',
      text: 'Company shall pay Provider within forty-five (45) days of receipt of a valid invoice.',
      category: ClauseCategory.Commercial,
      riskLevel: RiskLevel.Low,
      confidence: 0.95,
      explanation:
        '45-day payment terms are standard and within our acceptable range (30-60 days).',
      issues: [],
      recommendedAction: RecommendedAction.Accept,
      suggestedClauseId: undefined,
      suggestedLanguage: undefined,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    },
    {
      id: 'clause-7',
      sectionNumber: '9',
      sectionTitle: 'Governing Law',
      text: 'This Agreement shall be governed by the laws of the State of Kansas.',
      category: ClauseCategory.DisputeResolution,
      riskLevel: RiskLevel.Low,
      confidence: 0.98,
      explanation:
        'Kansas governing law is our preferred jurisdiction. No issues detected.',
      issues: [],
      recommendedAction: RecommendedAction.Accept,
      suggestedClauseId: undefined,
      suggestedLanguage: undefined,
      fallbackOptions: [],
      startOffset: 0,
      endOffset: 0,
    }
  );

  return clauses;
}

interface ClauseLibraryEntry {
  id: string;
  category: ClauseCategory;
  subcategory: string;
  positionTier: string;
  text: string;
  riskLevel: RiskLevel;
  summary: string;
}

function getMockClauseLibrary(): ClauseLibraryEntry[] {
  return [
    {
      id: 'LIA-001-v2',
      category: ClauseCategory.Liability,
      subcategory: 'cap-mutual',
      positionTier: 'preferred',
      text: "Each party's total liability under this Agreement shall not exceed the greater of $500,000 or the total fees paid or payable during the twelve (12) month period preceding the claim.",
      riskLevel: RiskLevel.Low,
      summary:
        'Mutual liability cap at 12-month fees or $500K floor. Standard for balanced commercial agreements.',
    },
    {
      id: 'INDEM-001-v3',
      category: ClauseCategory.Indemnification,
      subcategory: 'mutual-indemnification',
      positionTier: 'preferred',
      text: 'Each party shall defend, indemnify, and hold harmless the other party from and against any third-party claims, damages, losses, and expenses arising out of the Indemnifying Party\'s breach, gross negligence, or IP infringement.',
      riskLevel: RiskLevel.Low,
      summary:
        'Mutual indemnification for breaches, gross negligence, and IP. Both parties protected equally.',
    },
    {
      id: 'IP-001-v2',
      category: ClauseCategory.IntellectualProperty,
      subcategory: 'work-product-ownership',
      positionTier: 'preferred',
      text: 'All deliverables created specifically for Company shall be owned by Company upon payment. Provider retains ownership of pre-existing IP and grants Company a perpetual, royalty-free, non-exclusive license.',
      riskLevel: RiskLevel.Low,
      summary:
        'Company owns custom work product. Provider keeps pre-existing IP with license-back.',
    },
    {
      id: 'TERM-002-v1',
      category: ClauseCategory.TermTermination,
      subcategory: 'convenience-termination',
      positionTier: 'preferred',
      text: 'Either party may terminate upon sixty (60) days prior written notice. Material breach termination requires thirty (30) day cure period.',
      riskLevel: RiskLevel.Low,
      summary:
        '60-day convenience termination with 30-day cure period for breach.',
    },
  ];
}
