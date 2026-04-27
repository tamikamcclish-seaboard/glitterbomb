/**
 * Analysis pipeline types for LegalLens
 */

export interface AnalysisRequest {
  content: string;
  options: AnalysisOptions;
}

export interface AnalysisOptions {
  contractType: ContractType;
  dealSide: DealSide;
  riskTolerance: RiskTolerance;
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
  score: number; // 0-100
  dimensions: RiskDimension[];
  clausesAnalyzed: number;
  clausesFlagged: number;
  explanation: string;
}

export interface RiskDimension {
  name: string;
  score: number; // 0-100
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
  confidence: number; // 0.0 - 1.0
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
  parties: Party[];
  dates: ExtractedDate[];
  amounts: MonetaryAmount[];
  definedTerms: DefinedTerm[];
  documentHash: string;
}

export interface Party {
  name: string;
  role: string;
}

export interface ExtractedDate {
  label: string;
  value: string;
  type: 'effective' | 'expiration' | 'renewal' | 'other';
}

export interface MonetaryAmount {
  label: string;
  value: number;
  currency: string;
  context: string;
}

export interface DefinedTerm {
  term: string;
  definition?: string;
}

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

export enum RiskTolerance {
  Conservative = 'conservative',
  Standard = 'standard',
  Permissive = 'permissive',
}

export enum ApprovalLevel {
  None = 'none',
  LegalLead = 'legal-lead',
  GC = 'gc',
  Executive = 'executive',
}

export type ReviewStatus = 'approved' | 'pending' | 'rejected' | 'unreviewed';
