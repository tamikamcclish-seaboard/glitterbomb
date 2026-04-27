/**
 * Tests for the feedback service
 */

import { feedbackService } from '../../services/feedbackService';

describe('feedbackService', () => {
  describe('submit', () => {
    it('creates feedback with correct fields', async () => {
      const feedback = await feedbackService.submit({
        clauseId: 'clause-1',
        analysisId: 'analysis-123',
        rating: 'accurate',
        comment: 'Great analysis',
      });

      expect(feedback.id).toMatch(/^fb-/);
      expect(feedback.clauseId).toBe('clause-1');
      expect(feedback.analysisId).toBe('analysis-123');
      expect(feedback.rating).toBe('accurate');
      expect(feedback.comment).toBe('Great analysis');
      expect(feedback.createdAt).toBeInstanceOf(Date);
      expect(feedback.createdBy).toBeTruthy();
    });

    it('defaults review decision to none', async () => {
      const feedback = await feedbackService.submit({
        clauseId: 'clause-2',
        analysisId: 'analysis-123',
        rating: 'inaccurate',
      });

      expect(feedback.reviewDecision).toBe('none');
    });

    it('accepts review decision', async () => {
      const feedback = await feedbackService.submit({
        clauseId: 'clause-3',
        analysisId: 'analysis-123',
        rating: 'partially-accurate',
        reviewDecision: 'modified',
      });

      expect(feedback.reviewDecision).toBe('modified');
    });
  });

  describe('getForClause', () => {
    it('returns feedback for a specific clause', async () => {
      const clauseId = 'clause-feedback-test';
      await feedbackService.submit({
        clauseId,
        analysisId: 'analysis-456',
        rating: 'accurate',
      });

      const results = await feedbackService.getForClause(clauseId);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].clauseId).toBe(clauseId);
    });

    it('returns empty for clause with no feedback', async () => {
      const results = await feedbackService.getForClause('no-feedback-clause');
      expect(results).toEqual([]);
    });
  });

  describe('escalate', () => {
    it('creates an escalation feedback entry', async () => {
      const feedback = await feedbackService.escalate(
        'clause-escalate',
        'analysis-789',
        'legal-lead',
        'Needs senior review'
      );

      expect(feedback.reviewDecision).toBe('escalated');
      expect(feedback.escalatedTo).toBe('legal-lead');
      expect(feedback.comment).toContain('legal-lead');
      expect(feedback.comment).toContain('Needs senior review');
    });
  });

  describe('getSummary', () => {
    it('returns accurate summary statistics', async () => {
      const summary = await feedbackService.getSummary();

      expect(summary.totalFeedback).toBeGreaterThanOrEqual(0);
      expect(summary.accurate).toBeGreaterThanOrEqual(0);
      expect(summary.partiallyAccurate).toBeGreaterThanOrEqual(0);
      expect(summary.inaccurate).toBeGreaterThanOrEqual(0);
      expect(summary.accuracyRate).toBeGreaterThanOrEqual(0);
      expect(summary.accuracyRate).toBeLessThanOrEqual(1);
    });
  });
});
