/**
 * Shared types for LegalLens backend
 * Mirrors the frontend models to keep the API contract in sync
 */

// ── Enums ──

export enum RiskLevel {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export enum ClauseCategory {
  Definitions = 'definitions',
  Scope = 'scope',
  Commercial = 'commercial',
  IntellectualProperty = 'ip',
  Liability = 'liability',
  Indemnification = 'indemnification',
  Confidentiality = 'confidentiality',
  DataPrivacy = 'data-privacy',
  TermTermination = 'term-termination',
  DisputeResolution = 'dispute-resolution',
  Boilerplate = 'boilerplate',
}

export enum RecommendedAction {
  Accept = 'accept',
  Review = 'review',
  Escalate = 'escalate',
  Reject = 'reject',
}

export enum ContractType {
  MSA = 'msa',
  NDA = 'nda',
  SaaS = 'saas',
  SOW = 'sow',
  Vendor = 'vendor',
  Employment = 'employment',
  Lease = 'lease',
  Other = 'other',
}

export enum DealSide {
  CustomerFacing = 'customer-facing',
  VendorFacing = 'vendor-facing',
  Bilateral = 'bilateral',
}

export enum ApprovalLevel {
  None = 'none',
  LegalLead = 'legal-lead',
  GC = 'gc',
  Executive = 'executive',
}

// ── Interfaces ──

export interface AnalysisRequest {
  content: string;
  options?: Partial<AnalysisOptions>;
}

export interface AnalysisOptions {
  contractType: ContractType;
  dealSide: DealSide;
  jurisdiction: string;
}

export interface AnalysisResult {
  id: string;
  timestamp: Date;
  summary: RiskSummary;
  clauses: ClauseAnalysis[];
  metadata: DocumentMetadata;
}

export interface RiskSummary {
  overall: RiskLevel;
  score: number;
  dimensions: RiskDimension[];
  clausesAnalyzed: number;
  clausesFlagged: number;
  explanation: string;
}

export interface RiskDimension {
  name: string;
  score: number;
  weight: number;
  factors: string[];
}

export interface ClauseAnalysis {
  id: string;
  sectionNumber: string;
  sectionTitle: string;
  text: string;
  category: ClauseCategory;
  riskLevel: RiskLevel;
  confidence: number;
  explanation: string;
  issues: string[];
  recommendedAction: RecommendedAction;
  suggestedClauseId?: string;
  suggestedLanguage?: string;
  fallbackOptions?: FallbackOption[];
  startOffset: number;
  endOffset: number;
}

export interface FallbackOption {
  tier: number;
  clauseId: string;
  text: string;
  approvalRequired: ApprovalLevel;
  tradeoffs: string;
}

export interface DocumentMetadata {
  parties: { name: string; role: string }[];
  dates: { label: string; value: string; type: string }[];
  amounts: { label: string; value: number; currency: string; context: string }[];
  definedTerms: { term: string; definition?: string }[];
  documentHash: string;
}

// ── Library types ──

export interface LibraryClause {
  id: string;
  category: ClauseCategory;
  subcategory: string;
  positionTier: 'preferred' | 'acceptable' | 'fallback' | 'unacceptable';
  title: string;
  text: string;
  summary: string;
  tags: string[];
  usageCount: number;
  lastUpdated: Date;
  createdBy: string;
}

export interface CreateClauseInput {
  category: ClauseCategory;
  subcategory: string;
  positionTier: 'preferred' | 'acceptable' | 'fallback' | 'unacceptable';
  title: string;
  text: string;
  summary: string;
  tags: string[];
}

// ── Compare types ──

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

export interface CompareRequest {
  baseText: string;
  compareText: string;
  baseName?: string;
  compareName?: string;
}

export interface ComparisonResult {
  id: string;
  timestamp: Date;
  baseVersion: { name: string; hash: string };
  compareVersion: { name: string; hash: string };
  changes: ClauseChange[];
  summary: ComparisonSummary;
}

export interface ClauseChange {
  id: string;
  sectionNumber: string;
  sectionTitle: string;
  changeType: ChangeType;
  riskImpact: RiskImpact;
  significance: 'minor' | 'moderate' | 'major';
  baseText?: string;
  compareText?: string;
  explanation: string;
}

export interface ComparisonSummary {
  totalChanges: number;
  added: number;
  removed: number;
  modified: number;
  riskImproved: number;
  riskWorsened: number;
  overallAssessment: string;
}
