/**
 * Tests for the Zustand application store
 */

import { useAppStore } from '../../store/store';
import { ContractType, DealSide, RiskLevel, RiskTolerance, ClauseCategory, RecommendedAction } from '../../models/analysis';

describe('useAppStore', () => {
  beforeEach(() => {
    // Reset store to defaults before each test
    useAppStore.setState({
      view: 'summary',
      isAnalyzing: false,
      analysisProgress: '',
      analysisResult: null,
      analysisError: null,
      selectedClause: null,
      settings: {
        contractType: ContractType.MSA,
        dealSide: DealSide.CustomerFacing,
        riskTolerance: RiskTolerance.Standard,
        autoAnalyze: true,
        showNotifications: true,
        emailSummary: false,
      },
      userName: null,
      userRole: null,
    });
  });

  describe('view management', () => {
    it('starts with summary view', () => {
      const state = useAppStore.getState();
      expect(state.view).toBe('summary');
    });

    it('sets view correctly', () => {
      useAppStore.getState().setView('library');
      expect(useAppStore.getState().view).toBe('library');
    });

    it('supports all defined views', () => {
      const views = ['summary', 'clause-detail', 'library', 'settings', 'compare'] as const;
      views.forEach((view) => {
        useAppStore.getState().setView(view);
        expect(useAppStore.getState().view).toBe(view);
      });
    });
  });

  describe('analysis state', () => {
    it('starts not analyzing', () => {
      const state = useAppStore.getState();
      expect(state.isAnalyzing).toBe(false);
      expect(state.analysisProgress).toBe('');
      expect(state.analysisResult).toBeNull();
      expect(state.analysisError).toBeNull();
    });

    it('sets analyzing with progress message', () => {
      useAppStore.getState().setAnalyzing(true, 'Extracting clauses...');
      const state = useAppStore.getState();
      expect(state.isAnalyzing).toBe(true);
      expect(state.analysisProgress).toBe('Extracting clauses...');
      expect(state.analysisError).toBeNull();
    });

    it('sets analyzing with default empty progress', () => {
      useAppStore.getState().setAnalyzing(true);
      expect(useAppStore.getState().analysisProgress).toBe('');
    });

    it('sets analysis result and stops analyzing', () => {
      useAppStore.getState().setAnalyzing(true, 'Working...');

      const mockResult = {
        id: 'test-1',
        timestamp: new Date(),
        summary: {
          overall: RiskLevel.Medium,
          score: 75,
          dimensions: [
            { name: 'Financial', score: 80, weight: 0.3, factors: ['Low cap'] },
          ],
          clausesAnalyzed: 6,
          clausesFlagged: 3,
          explanation: 'Test',
        },
        clauses: [],
        metadata: {
          parties: [{ name: 'A', role: 'Company' }],
          dates: [],
          amounts: [],
          definedTerms: [],
          documentHash: 'test-hash',
        },
      };

      useAppStore.getState().setAnalysisResult(mockResult);
      const state = useAppStore.getState();
      expect(state.analysisResult).toBe(mockResult);
      expect(state.isAnalyzing).toBe(false);
      expect(state.analysisProgress).toBe('');
    });

    it('sets analysis error and stops analyzing', () => {
      useAppStore.getState().setAnalyzing(true, 'Working...');
      useAppStore.getState().setAnalysisError('Failed to connect');

      const state = useAppStore.getState();
      expect(state.analysisError).toBe('Failed to connect');
      expect(state.isAnalyzing).toBe(false);
      expect(state.analysisProgress).toBe('');
    });
  });

  describe('clause selection', () => {
    it('starts with no clause selected', () => {
      expect(useAppStore.getState().selectedClause).toBeNull();
    });

    it('selects a clause and navigates to detail view', () => {
      const clause = {
        id: 'c1',
        title: 'Test Clause',
        category: ClauseCategory.Indemnification,
        riskLevel: RiskLevel.High,
        originalText: 'Sample text',
        summary: 'Test summary',
        recommendedAction: RecommendedAction.Revise,
        flagged: true,
        reviewStatus: 'pending' as any,
      };

      useAppStore.getState().selectClause(clause);
      const state = useAppStore.getState();
      expect(state.selectedClause).toBe(clause);
      expect(state.view).toBe('clause-detail');
    });

    it('deselects clause and returns to summary', () => {
      const clause = {
        id: 'c1',
        title: 'Test',
        category: ClauseCategory.Indemnification,
        riskLevel: RiskLevel.Low,
        originalText: 'text',
        summary: 'summary',
        recommendedAction: RecommendedAction.Accept,
        flagged: false,
        reviewStatus: 'accepted' as any,
      };

      useAppStore.getState().selectClause(clause);
      useAppStore.getState().selectClause(null);

      const state = useAppStore.getState();
      expect(state.selectedClause).toBeNull();
      expect(state.view).toBe('summary');
    });
  });

  describe('settings', () => {
    it('has valid defaults', () => {
      const { settings } = useAppStore.getState();
      expect(settings.contractType).toBe(ContractType.MSA);
      expect(settings.dealSide).toBe(DealSide.CustomerFacing);
      expect(settings.riskTolerance).toBe(RiskTolerance.Standard);
      expect(settings.autoAnalyze).toBe(true);
      expect(settings.showNotifications).toBe(true);
      expect(settings.emailSummary).toBe(false);
    });

    it('updates partial settings', () => {
      useAppStore.getState().updateSettings({ riskTolerance: RiskTolerance.Conservative });
      const { settings } = useAppStore.getState();
      expect(settings.riskTolerance).toBe(RiskTolerance.Conservative);
      // Other settings unchanged
      expect(settings.contractType).toBe(ContractType.MSA);
      expect(settings.autoAnalyze).toBe(true);
    });

    it('updates multiple settings at once', () => {
      useAppStore.getState().updateSettings({
        emailSummary: true,
        autoAnalyze: false,
        contractType: ContractType.Vendor,
      });

      const { settings } = useAppStore.getState();
      expect(settings.emailSummary).toBe(true);
      expect(settings.autoAnalyze).toBe(false);
      expect(settings.contractType).toBe(ContractType.Vendor);
    });
  });

  describe('auth state', () => {
    it('starts with no user', () => {
      const state = useAppStore.getState();
      expect(state.userName).toBeNull();
      expect(state.userRole).toBeNull();
    });

    it('sets user info', () => {
      useAppStore.getState().setUser('John Doe', 'Reviewer');
      const state = useAppStore.getState();
      expect(state.userName).toBe('John Doe');
      expect(state.userRole).toBe('Reviewer');
    });

    it('clears user info on logout', () => {
      useAppStore.getState().setUser('John', 'Admin');
      useAppStore.getState().setUser(null, null);
      const state = useAppStore.getState();
      expect(state.userName).toBeNull();
      expect(state.userRole).toBeNull();
    });
  });
});
