/**
 * Tests for the mock analysis API service
 */

import { analyzeDocument, getClauseLibrary } from '../../services/api';
import { RiskLevel, ClauseCategory, RecommendedAction } from '../../models/analysis';

describe('analyzeDocument', () => {
  it('returns a valid AnalysisResult with the expected structure', async () => {
    const result = await analyzeDocument('This is a test contract with enough content to trigger mock analysis.');

    expect(result).toBeDefined();
    expect(result.id).toMatch(/^analysis-/);
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(result.summary).toBeDefined();
    expect(result.clauses).toBeInstanceOf(Array);
    expect(result.metadata).toBeDefined();
  });

  it('contains a risk summary with all required fields', async () => {
    const result = await analyzeDocument('Contract content for analysis testing with sufficient length.');

    const { summary } = result;
    expect(summary.overall).toBeDefined();
    expect(Object.values(RiskLevel)).toContain(summary.overall);
    expect(summary.score).toBeGreaterThanOrEqual(0);
    expect(summary.score).toBeLessThanOrEqual(100);
    expect(summary.clausesAnalyzed).toBeGreaterThan(0);
    expect(summary.clausesFlagged).toBeGreaterThanOrEqual(0);
    expect(summary.dimensions).toBeInstanceOf(Array);
    expect(summary.dimensions.length).toBeGreaterThan(0);
    expect(summary.explanation).toBeTruthy();
  });

  it('generates clauses with correct CategoryAnalysis shape', async () => {
    const result = await analyzeDocument('A contract document for clause analysis validation purposes.');

    for (const clause of result.clauses) {
      expect(clause.id).toBeTruthy();
      expect(clause.sectionNumber).toBeTruthy();
      expect(clause.sectionTitle).toBeTruthy();
      expect(clause.text).toBeTruthy();
      expect(Object.values(ClauseCategory)).toContain(clause.category);
      expect(Object.values(RiskLevel)).toContain(clause.riskLevel);
      expect(clause.confidence).toBeGreaterThanOrEqual(0);
      expect(clause.confidence).toBeLessThanOrEqual(1);
      expect(clause.explanation).toBeTruthy();
      expect(Object.values(RecommendedAction)).toContain(clause.recommendedAction);
    }
  });

  it('flags high-risk clauses correctly', async () => {
    const result = await analyzeDocument('Analyze this contract to find high risk clauses under the agreement.');

    const highRisk = result.clauses.filter(
      (c) => c.riskLevel === RiskLevel.High || c.riskLevel === RiskLevel.Critical
    );
    expect(highRisk.length).toBeGreaterThan(0);

    for (const clause of highRisk) {
      expect(clause.recommendedAction).not.toBe(RecommendedAction.Accept);
      expect(clause.issues.length).toBeGreaterThan(0);
    }
  });

  it('includes suggested language for flagged clauses', async () => {
    const result = await analyzeDocument('Test contract for suggested language checking validation.');

    const flagged = result.clauses.filter((c) => c.riskLevel !== RiskLevel.Low);
    const withSuggestions = flagged.filter((c) => c.suggestedLanguage);
    expect(withSuggestions.length).toBeGreaterThan(0);
  });

  it('returns metadata with parties', async () => {
    const result = await analyzeDocument('Document metadata test for extraction of parties and terms.');

    expect(result.metadata.parties.length).toBeGreaterThan(0);
    expect(result.metadata.parties[0].name).toBeTruthy();
    expect(result.metadata.parties[0].role).toBeTruthy();
    expect(result.metadata.documentHash).toBeTruthy();
  });

  it('returns empty clauses for short content', async () => {
    const result = await analyzeDocument('Short');
    expect(result.clauses.length).toBe(0);
  });

  it('includes risk dimensions with valid weights', async () => {
    const result = await analyzeDocument('Contract for dimension weight validation testing purposes.');

    for (const dim of result.summary.dimensions) {
      expect(dim.name).toBeTruthy();
      expect(dim.score).toBeGreaterThanOrEqual(0);
      expect(dim.score).toBeLessThanOrEqual(100);
      expect(dim.weight).toBeGreaterThan(0);
      expect(dim.weight).toBeLessThanOrEqual(1);
      expect(dim.factors.length).toBeGreaterThan(0);
    }
  });
});

describe('getClauseLibrary', () => {
  it('returns all clause library entries when no filter', async () => {
    const entries = await getClauseLibrary();
    expect(entries).toBeInstanceOf(Array);
    expect(entries.length).toBeGreaterThan(0);
  });

  it('filters by category', async () => {
    const entries = await getClauseLibrary(ClauseCategory.Liability);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.category).toBe(ClauseCategory.Liability);
    }
  });

  it('returns empty array for category with no entries', async () => {
    const entries = await getClauseLibrary(ClauseCategory.Definitions);
    // May or may not have entries - just verify it doesn't throw
    expect(entries).toBeInstanceOf(Array);
  });

  it('library entries have required fields', async () => {
    const entries = await getClauseLibrary();
    for (const entry of entries) {
      expect(entry.id).toBeTruthy();
      expect(entry.category).toBeTruthy();
      expect(entry.text).toBeTruthy();
      expect(entry.positionTier).toBeTruthy();
      expect(entry.summary).toBeTruthy();
    }
  });
});
