/**
 * Feedback service — tracks user feedback on clause analysis accuracy,
 * review decisions, and escalation requests.
 */

export interface ClauseFeedback {
  id: string;
  clauseId: string;
  analysisId: string;
  rating: 'accurate' | 'partially-accurate' | 'inaccurate';
  comment: string;
  reviewDecision: ReviewDecision;
  escalatedTo?: string;
  createdAt: Date;
  createdBy: string;
}

export type ReviewDecision =
  | 'accepted'
  | 'rejected'
  | 'escalated'
  | 'modified'
  | 'deferred'
  | 'none';

export interface FeedbackSummary {
  totalFeedback: number;
  accurate: number;
  partiallyAccurate: number;
  inaccurate: number;
  accuracyRate: number;
}

export interface CreateFeedbackInput {
  clauseId: string;
  analysisId: string;
  rating: ClauseFeedback['rating'];
  comment?: string;
  reviewDecision?: ReviewDecision;
  escalatedTo?: string;
}

class FeedbackService {
  private feedbackStore: Map<string, ClauseFeedback> = new Map();

  async submit(input: CreateFeedbackInput): Promise<ClauseFeedback> {
    // TODO: POST to backend API
    await this.simulateDelay(300);

    const feedback: ClauseFeedback = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clauseId: input.clauseId,
      analysisId: input.analysisId,
      rating: input.rating,
      comment: input.comment || '',
      reviewDecision: input.reviewDecision || 'none',
      escalatedTo: input.escalatedTo,
      createdAt: new Date(),
      createdBy: 'developer@seaboard.com',
    };

    this.feedbackStore.set(feedback.id, feedback);
    return feedback;
  }

  async getForClause(clauseId: string): Promise<ClauseFeedback[]> {
    await this.simulateDelay(100);
    return Array.from(this.feedbackStore.values()).filter(
      (f) => f.clauseId === clauseId
    );
  }

  async getForAnalysis(analysisId: string): Promise<ClauseFeedback[]> {
    await this.simulateDelay(100);
    return Array.from(this.feedbackStore.values()).filter(
      (f) => f.analysisId === analysisId
    );
  }

  async getSummary(): Promise<FeedbackSummary> {
    await this.simulateDelay(100);
    const all = Array.from(this.feedbackStore.values());
    const accurate = all.filter((f) => f.rating === 'accurate').length;
    const partial = all.filter((f) => f.rating === 'partially-accurate').length;
    const inaccurate = all.filter((f) => f.rating === 'inaccurate').length;
    return {
      totalFeedback: all.length,
      accurate,
      partiallyAccurate: partial,
      inaccurate,
      accuracyRate: all.length > 0 ? accurate / all.length : 0,
    };
  }

  async escalate(
    clauseId: string,
    analysisId: string,
    escalatedTo: string,
    note: string
  ): Promise<ClauseFeedback> {
    return this.submit({
      clauseId,
      analysisId,
      rating: 'partially-accurate',
      comment: `Escalated to ${escalatedTo}: ${note}`,
      reviewDecision: 'escalated',
      escalatedTo,
    });
  }

  private simulateDelay(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}

export const feedbackService = new FeedbackService();
