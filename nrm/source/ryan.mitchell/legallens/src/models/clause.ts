/**
 * Clause library types for LegalLens
 */

import { ApprovalLevel, ClauseCategory, ContractType, DealSide, RiskLevel } from './analysis';

export interface ClauseEntry {
  id: string;
  version: string;
  previousVersions: string[];

  // Classification
  category: ClauseCategory;
  subcategory: string;
  tags: string[];

  // Applicability
  contractTypes: ContractType[];
  dealSide: DealSide;
  jurisdictions: string[];
  industries: string[];

  // Position
  positionTier: PositionTier;
  riskLevel: RiskLevel;

  // Content
  text: string;
  summary: string;
  keyTerms: KeyTerm[];

  // Governance
  approvalRequired: ApprovalLevel;
  owner: string;
  lastReviewed: string;
  reviewCadence: ReviewCadence;

  // Guidance
  usageGuidance: string;
  rationale: string;
  negotiationTips: string;

  // Relationships
  relatedClauses: string[];
  incompatibleWith: string[];
  requiredWith: string[];

  // Analytics
  usageCount: number;
  acceptanceRate: number;
  avgNegotiationCycles: number;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface Playbook {
  id: string;
  name: string;
  category: ClauseCategory;
  description: string;

  preferredClauseId: string;
  fallbackHierarchy: PlaybookFallback[];
  unacceptablePatterns: UnacceptablePattern[];

  escalationRules: EscalationRule[];
  negotiationStrategy: string;
  walkAwayThreshold: string;
  counterpartyResponses: CounterpartyResponse[];

  owner: string;
  lastUpdated: string;
  approvers: string[];
}

export interface PlaybookFallback {
  tier: number;
  clauseId: string;
  approvalRequired: ApprovalLevel;
  conditions: string;
  tradeoffs: string;
}

export interface UnacceptablePattern {
  pattern: string;
  description: string;
  risk: string;
  suggestedResponse: string;
}

export interface EscalationRule {
  trigger: EscalationTrigger;
  threshold?: number | string;
  escalateTo: string;
  timeLimit: string;
  autoEscalate: boolean;
}

export interface CounterpartyResponse {
  scenario: string;
  response: string;
  fallbackOffer: string;
}

export enum PositionTier {
  Preferred = 'preferred',
  Fallback1 = 'fallback-1',
  Fallback2 = 'fallback-2',
  BottomLine = 'bottom-line',
  Unacceptable = 'unacceptable',
}

export enum ReviewCadence {
  Quarterly = 'quarterly',
  SemiAnnual = 'semi-annual',
  Annual = 'annual',
}

export type EscalationTrigger = 'deal-value' | 'deviation-tier' | 'customer-tier' | 'manual';
